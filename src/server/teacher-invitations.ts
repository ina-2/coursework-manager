import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { query, withTransaction } from "./database";
import { getTransactionalEmailSettings, sendTransactionalEmail } from "./transactional-email";
import { buildTeacherInvitationUrl, renderTeacherInvitationEmail, renderTeacherRegistrationCompleteEmail } from "@/services/teacher-invitation-email";
import type { UserProfile } from "@/types/coursework";

export const TEACHER_INVITATION_ERROR = "教師招待を確認できませんでした。";
export const INVITATION_NOT_AVAILABLE = "INVITATION_NOT_AVAILABLE";
export const EMAIL_ALREADY_REGISTERED = "EMAIL_ALREADY_REGISTERED";
export const EMAIL_DELIVERY_FAILED = "EMAIL_DELIVERY_FAILED";
const INVITATION_HOURS = 72;

type Runner = Pick<PoolClient, "query">;
type InvitationRow = {
  id: string;
  email: string;
  expires_at: unknown;
  used_at: unknown | null;
  revoked_at: unknown | null;
};
type DeliveryStatus = "pending" | "sent" | "failed" | "bounced";

export type TeacherInvitationSummary = {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  revokedAt?: string;
  status: "available" | "used" | "expired" | "revoked";
  deliveryStatus?: DeliveryStatus;
  providerMessageId?: string;
  isResend?: boolean;
};

export function normalizeInvitationEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function lockAccountEmail(client: Runner, email: string) {
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [email]);
}

export async function issueTeacherInvitation(actor: UserProfile | null, rawEmail: string) {
  const email = normalizeInvitationEmail(rawEmail);
  let auditAction = "teacher_invitation.issue";
  let deliveryFailureRecorded = false;
  try {
    assertAdmin(actor);
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("INVALID_EMAIL");
    const outcome = await withTransaction(async (client) => {
      await lockAccountEmail(client, email);
      if ((await client.query("SELECT 1 FROM users WHERE email=$1", [email])).rowCount) {
        throw new Error(EMAIL_ALREADY_REGISTERED);
      }
      const revoked = await client.query<{ id: string }>(
        "UPDATE teacher_invitations SET revoked_at=now(),revoked_by=$1 WHERE email=$2 AND used_at IS NULL AND revoked_at IS NULL RETURNING id",
        [actor.id, email],
      );
      const isResend = Boolean(revoked.rowCount);
      auditAction = isResend ? "teacher_invitation.reissue" : "teacher_invitation.issue";
      const token = randomBytes(32).toString("hex");
      const id = randomUUID();
      const deliveryId = randomUUID();
      await client.query(
        "INSERT INTO teacher_invitations(id,email,token_hash,created_by,expires_at) VALUES($1,$2,$3,$4,now()+make_interval(hours=>$5::int))",
        [id, email, hashInvitationToken(token), actor.id, INVITATION_HOURS],
      );
      await client.query(
        "INSERT INTO teacher_invitation_deliveries(id,invitation_id,kind,status,is_resend) VALUES($1,$2,'invitation','pending',$3)",
        [deliveryId, id, isResend],
      );
      try {
        const providerMessageId = await sendInvitationEmail({ email, token, administratorName: actor.name });
        await client.query(
          "UPDATE teacher_invitation_deliveries SET status='sent',provider_message_id=$1,updated_at=now() WHERE id=$2",
          [providerMessageId, deliveryId],
        );
        await writeAudit(client, {
          action: auditAction,
          result: "success",
          actor,
          targetEmail: email,
          invitationId: id,
          metadata: { revokedInvitationCount: revoked.rowCount ?? 0, deliveryStatus: "sent" },
        });
      } catch {
        await client.query(
          "UPDATE teacher_invitations SET revoked_at=now(),revoked_by=$1 WHERE id=$2 AND used_at IS NULL AND revoked_at IS NULL",
          [actor.id, id],
        );
        await client.query(
          "UPDATE teacher_invitation_deliveries SET status='failed',updated_at=now() WHERE id=$1",
          [deliveryId],
        );
        await writeAudit(client, {
          action: auditAction,
          result: "failure",
          actor,
          targetEmail: email,
          invitationId: id,
          metadata: { deliveryStatus: "failed" },
        });
        return { ok: false as const };
      }
      const row = (await client.query<{ created_at: unknown; expires_at: unknown }>(
        "SELECT created_at,expires_at FROM teacher_invitations WHERE id=$1",
        [id],
      )).rows[0];
      return {
        ok: true as const,
        invitation: {
          id,
          email,
          createdAt: toIso(row.created_at),
          expiresAt: toIso(row.expires_at),
          status: "available" as const,
          deliveryStatus: "sent" as const,
          isResend,
        },
      };
    });
    if (!outcome.ok) {
      deliveryFailureRecorded = true;
      throw new Error(EMAIL_DELIVERY_FAILED);
    }
    return { invitation: outcome.invitation };
  } catch (error) {
    if (!deliveryFailureRecorded) await recordAuditFailure(actor, auditAction, email).catch(() => {});
    throw error;
  }
}

export async function listTeacherInvitations(actor: UserProfile | null): Promise<TeacherInvitationSummary[]> {
  assertAdmin(actor);
  const rows = await query<InvitationRow & {
    created_at: unknown;
    delivery_status: DeliveryStatus | null;
    provider_message_id: string | null;
    is_resend: boolean | null;
  }>(`SELECT invitation.id,invitation.email,invitation.created_at,invitation.expires_at,invitation.used_at,invitation.revoked_at,
      delivery.status AS delivery_status,delivery.provider_message_id,delivery.is_resend
    FROM teacher_invitations invitation
    LEFT JOIN LATERAL (
      SELECT status,provider_message_id,is_resend FROM teacher_invitation_deliveries
      WHERE invitation_id=invitation.id AND kind='invitation' ORDER BY created_at DESC LIMIT 1
    ) delivery ON true
    ORDER BY invitation.created_at DESC`);
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    createdAt: toIso(row.created_at),
    expiresAt: toIso(row.expires_at),
    usedAt: row.used_at ? toIso(row.used_at) : undefined,
    revokedAt: row.revoked_at ? toIso(row.revoked_at) : undefined,
    status: invitationStatus(row),
    deliveryStatus: row.delivery_status ?? undefined,
    providerMessageId: row.provider_message_id ?? undefined,
    isResend: row.is_resend ?? undefined,
  }));
}

export async function revokeTeacherInvitation(actor: UserProfile | null, id: string) {
  try {
    assertAdmin(actor);
    await withTransaction(async (client) => {
      const result = await client.query<{ email: string }>(
        "UPDATE teacher_invitations SET revoked_at=now(),revoked_by=$1 WHERE id=$2 AND used_at IS NULL AND revoked_at IS NULL AND expires_at>now() RETURNING email",
        [actor.id, id],
      );
      if (!result.rowCount) {
        const existing = await client.query("SELECT 1 FROM teacher_invitations WHERE id=$1", [id]);
        throw new Error(existing.rowCount ? INVITATION_NOT_AVAILABLE : "NOT_FOUND");
      }
      await writeAudit(client, { action: "teacher_invitation.revoke", result: "success", actor, targetEmail: result.rows[0].email, invitationId: id });
    });
  } catch (error) {
    const invitation = (await query<{ id: string; email: string }>("SELECT id,email FROM teacher_invitations WHERE id=$1", [id]).catch(() => []))[0];
    await recordAuditFailure(actor, "teacher_invitation.revoke", invitation?.email, invitation?.id, { requestedInvitationId: id }).catch(() => {});
    throw error;
  }
}

export async function registerInvitedTeacher(input: { email: string; passwordHash: string; name: string }, token: string) {
  const email = normalizeInvitationEmail(input.email);
  const id = `tch-${randomUUID().slice(0, 8)}`;
  let registration: { actor: UserProfile; invitationId: string };
  try {
    registration = await withTransaction(async (client) => {
      await lockAccountEmail(client, email);
      const invitation = await lockValidInvitation(client, token, email);
      if ((await client.query("SELECT 1 FROM users WHERE email=$1", [email])).rowCount) throw new Error(TEACHER_INVITATION_ERROR);
      await client.query(
        "INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,$4,'teacher','/avatars/teacher.svg','')",
        [id, email, input.passwordHash, input.name],
      );
      await consumeInvitation(client, invitation.id, id);
      const actor = { id, name: input.name, role: "teacher" as const, avatarUrl: "/avatars/teacher.svg", bio: "" };
      await writeAudit(client, { action: "teacher_invitation.use", result: "success", actor, targetUserId: id, targetEmail: email, invitationId: invitation.id });
      return { actor, invitationId: invitation.id };
    });
  } catch (error) {
    await recordAuditFailure(null, "teacher_invitation.use", email).catch(() => {});
    throw normalizeInvitationError(error);
  }
  await sendRegistrationCompleteNotification(registration.actor, email, registration.invitationId);
  return registration.actor;
}

async function sendInvitationEmail(input: { email: string; token: string; administratorName: string }) {
  const settings = getTransactionalEmailSettings();
  const content = renderTeacherInvitationEmail({
    appName: settings.appName,
    schoolName: settings.schoolName,
    administratorName: input.administratorName,
    supportEmail: settings.supportEmail,
    invitationUrl: buildTeacherInvitationUrl(settings.appBaseUrl, input.token),
  });
  const result = await sendTransactionalEmail({
    to: input.email,
    from: settings.fromEmail,
    ...content,
    tracking: { clicks: false, opens: false },
  });
  return result.providerMessageId;
}

async function sendRegistrationCompleteNotification(actor: UserProfile, email: string, invitationId: string) {
  let status: "sent" | "failed" = "failed";
  let providerMessageId: string | undefined;
  try {
    const settings = getTransactionalEmailSettings();
    const content = renderTeacherRegistrationCompleteEmail(settings);
    providerMessageId = (await sendTransactionalEmail({
      to: email,
      from: settings.fromEmail,
      ...content,
      tracking: { clicks: false, opens: false },
    })).providerMessageId;
    status = "sent";
  } catch {}
  await withTransaction(async (client) => {
    await client.query(
      "INSERT INTO teacher_invitation_deliveries(id,invitation_id,kind,status,provider_message_id) VALUES($1,$2,'registration_complete',$3,$4)",
      [randomUUID(), invitationId, status, providerMessageId ?? null],
    );
    await writeAudit(client, {
      action: "teacher_registration.notification",
      result: status === "sent" ? "success" : "failure",
      actor,
      targetUserId: actor.id,
      targetEmail: email,
      invitationId,
      metadata: { deliveryStatus: status },
    });
  });
}

async function lockValidInvitation(client: PoolClient, token: string, email: string) {
  if (!token) throw new Error(TEACHER_INVITATION_ERROR);
  const row = (await client.query<InvitationRow>(
    "SELECT id,email,expires_at,used_at,revoked_at FROM teacher_invitations WHERE token_hash=$1 FOR UPDATE",
    [hashInvitationToken(token)],
  )).rows[0];
  if (!row || row.email !== email || row.used_at || row.revoked_at || new Date(row.expires_at as string) <= new Date()) throw new Error(TEACHER_INVITATION_ERROR);
  return row;
}

async function consumeInvitation(client: PoolClient, id: string, userId: string) {
  const result = await client.query(
    "UPDATE teacher_invitations SET used_at=now(),used_by=$1 WHERE id=$2 AND used_at IS NULL AND revoked_at IS NULL AND expires_at>now()",
    [userId, id],
  );
  if (!result.rowCount) throw new Error(TEACHER_INVITATION_ERROR);
}

function invitationStatus(row: InvitationRow): TeacherInvitationSummary["status"] {
  if (row.used_at) return "used";
  if (row.revoked_at) return "revoked";
  if (new Date(row.expires_at as string) <= new Date()) return "expired";
  return "available";
}

function assertAdmin(actor: UserProfile | null): asserts actor is UserProfile & { role: "admin" } {
  if (!actor) throw new Error("UNAUTHENTICATED");
  if (actor.role !== "admin") throw new Error("FORBIDDEN");
}

function normalizeInvitationError(error: unknown) {
  return error instanceof Error && error.message === TEACHER_INVITATION_ERROR ? error : new Error(TEACHER_INVITATION_ERROR);
}

function toIso(value: unknown) {
  return value instanceof Date ? value.toISOString() : String(value);
}

async function recordAuditFailure(actor: UserProfile | null, action: string, targetEmail?: string, invitationId?: string, metadata?: Record<string, unknown>) {
  await withTransaction((client) => writeAudit(client, { action, result: "failure", actor, targetEmail, invitationId, metadata }));
}

async function writeAudit(runner: Runner, input: {
  action: string;
  result: "success" | "failure";
  actor: UserProfile | null;
  targetUserId?: string;
  targetEmail?: string;
  invitationId?: string;
  metadata?: Record<string, unknown>;
}) {
  await runner.query(
    "INSERT INTO auth_audit_logs(id,action,result,actor_user_id,actor_role,target_user_id,target_email,invitation_id,metadata) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)",
    [randomUUID(), input.action, input.result, input.actor?.id ?? null, input.actor?.role ?? null, input.targetUserId ?? null, input.targetEmail ? normalizeInvitationEmail(input.targetEmail) : null, input.invitationId ?? null, JSON.stringify(input.metadata ?? {})],
  );
}
