import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import pg from "pg";
import { assertMarkedTestDatabase, requireTestDatabaseUrl } from "./test-database.mjs";

const baseUrl = process.env.BASE_URL;
if (!baseUrl) throw new Error("BASE_URL is required");
const { connectionString, database } = requireTestDatabaseUrl();
const client = new pg.Client({ connectionString });
const suffix = randomUUID().slice(0, 8);
const password = `Auth-${randomUUID()}`;
const ids = { admin: `adm-${suffix}`, teacher: `tch-existing-${suffix}`, student: `stu-existing-${suffix}`, otherStudent: `stu-other-${suffix}` };
const emails = {
  admin: `admin-${suffix}@integration.test`, teacher: `teacher-${suffix}@integration.test`,
  student: `student-${suffix}@integration.test`, otherStudent: `other-${suffix}@integration.test`,
};
const createdEmails = [];
const knownTokens = [];

function hashPassword(value) { const salt = randomBytes(16).toString("hex"); return `${salt}:${scryptSync(value, salt, 64).toString("hex")}`; }
function tokenHash(value) { return createHash("sha256").update(value).digest("hex"); }
async function api(path, { method = "GET", cookie, body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = {};
  try { json = text ? JSON.parse(text) : {}; } catch {}
  return { response, json, text };
}
async function login(email) {
  const result = await api("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(result.response.status, 200, result.text);
  const cookie = result.response.headers.get("set-cookie")?.split(";", 1)[0];
  assert.ok(cookie);
  return cookie;
}
async function sendInvite(cookie, email, headers) {
  return api("/api/admin/teacher-invitations", { method: "POST", cookie, body: { email }, headers });
}
async function registerTeacher(email, token) {
  createdEmails.push(email.trim().toLowerCase());
  return api("/api/auth/teacher-registration", {
    method: "POST",
    headers: { Cookie: `teacher_invitation_token=${token}` },
    body: { email, password, name: "Invited Teacher" },
  });
}
async function insertInvitation(email, state = "available", suppliedToken) {
  const id = `manual-${randomUUID()}`;
  const token = suppliedToken ?? randomBytes(32).toString("hex");
  knownTokens.push(token);
  const createdAt = state === "expired" ? "now()-interval '73 hours'" : "now()";
  const expiresAt = state === "expired" ? "now()-interval '1 hour'" : "now()+interval '72 hours'";
  await client.query(
    `INSERT INTO teacher_invitations(id,email,token_hash,created_by,created_at,expires_at,revoked_at,revoked_by)
     VALUES($1,$2,$3,$4,${createdAt},${expiresAt},${state === "revoked" ? "now()" : "NULL"},${state === "revoked" ? "$4" : "NULL"})`,
    [id, email, tokenHash(token), ids.admin],
  );
  return { id, token, email };
}
async function setup() {
  await client.query("BEGIN");
  try {
    for (const [id, email, name, role] of [
      [ids.admin, emails.admin, '<Admin & "School">', "admin"],
      [ids.teacher, emails.teacher, "Existing Teacher", "teacher"],
      [ids.student, emails.student, "Existing Student", "student"],
      [ids.otherStudent, emails.otherStudent, "Other Student", "student"],
    ]) await client.query(
      "INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,$4,$5,$6,'')",
      [id, email, hashPassword(password), name, role, role === "student" ? "/avatars/student.svg" : "/avatars/teacher.svg"],
    );
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
}
async function cleanup() {
  await client.query("BEGIN");
  try {
    const fixtureIds = [...Object.values(ids), ...(await client.query("SELECT id FROM users WHERE email=ANY($1::text[])", [createdEmails])).rows.map((row) => row.id)];
    await client.query("DELETE FROM auth_audit_logs WHERE actor_user_id=ANY($1::text[]) OR target_user_id=ANY($1::text[]) OR target_email LIKE $2 OR target_email='delivery-fail@integration.test'", [fixtureIds, `%${suffix}%`]);
    await client.query("DELETE FROM teacher_invitations WHERE created_by=$1", [ids.admin]);
    await client.query("DELETE FROM users WHERE id=ANY($1::text[])", [fixtureIds]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
}

await client.connect();
try {
  await assertMarkedTestDatabase(client, database);
  await setup();
  const cookies = { admin: await login(emails.admin), teacher: await login(emails.teacher), student: await login(emails.student), otherStudent: await login(emails.otherStudent) };

  const unauthorized = `unauthorized-${suffix}@integration.test`;
  assert.equal((await sendInvite(undefined, unauthorized)).response.status, 401);
  assert.equal((await sendInvite(cookies.teacher, unauthorized)).response.status, 403);
  assert.equal((await sendInvite(cookies.otherStudent, unauthorized)).response.status, 403);

  const registered = await sendInvite(cookies.admin, emails.student);
  assert.equal(registered.response.status, 409);
  assert.equal((await client.query("SELECT count(*)::int count FROM teacher_invitations WHERE email=$1", [emails.student])).rows[0].count, 0);

  const failed = await sendInvite(cookies.admin, "delivery-fail@integration.test");
  assert.equal(failed.response.status, 502);
  assert.equal(JSON.stringify(failed.json).includes("token"), false);
  const failedRow = (await client.query(`SELECT invitation.revoked_at,delivery.status,delivery.provider_message_id
    FROM teacher_invitations invitation JOIN teacher_invitation_deliveries delivery ON delivery.invitation_id=invitation.id
    WHERE invitation.email='delivery-fail@integration.test' ORDER BY invitation.created_at DESC LIMIT 1`)).rows[0];
  assert.ok(failedRow.revoked_at);
  assert.equal(failedRow.status, "failed");
  assert.equal(failedRow.provider_message_id, null);

  const targetEmail = `mail-target-${suffix}@integration.test`;
  const issued = await sendInvite(cookies.admin, targetEmail, { Host: "attacker.example" });
  assert.equal(issued.response.status, 201, issued.text);
  assert.equal("token" in issued.json, false);
  assert.equal(JSON.stringify(issued.json).includes("teacher-register"), false);
  const issuedRow = (await client.query(`SELECT invitation.id,invitation.token_hash,delivery.status,delivery.provider_message_id
    FROM teacher_invitations invitation JOIN teacher_invitation_deliveries delivery ON delivery.invitation_id=invitation.id
    WHERE invitation.email=$1 AND invitation.used_at IS NULL AND invitation.revoked_at IS NULL`, [targetEmail])).rows[0];
  assert.equal(issuedRow.token_hash.length, 64);
  assert.equal(issuedRow.status, "sent");
  assert.match(issuedRow.provider_message_id, /^fake-/);

  const oldInvite = await insertInvitation(`reissue-${suffix}@integration.test`);
  const resent = await sendInvite(cookies.admin, oldInvite.email);
  assert.equal(resent.response.status, 201);
  assert.ok((await client.query("SELECT revoked_at FROM teacher_invitations WHERE id=$1", [oldInvite.id])).rows[0].revoked_at);
  const commonError = (await registerTeacher(oldInvite.email, oldInvite.token)).json.error;

  const concurrentEmail = `concurrent-${suffix}@integration.test`;
  const concurrent = await Promise.all([sendInvite(cookies.admin, concurrentEmail), sendInvite(cookies.admin, concurrentEmail)]);
  assert.deepEqual(concurrent.map((item) => item.response.status), [201, 201]);
  assert.equal((await client.query("SELECT count(*)::int count FROM teacher_invitations WHERE email=$1 AND used_at IS NULL AND revoked_at IS NULL", [concurrentEmail])).rows[0].count, 1);
  assert.ok((await client.query("SELECT bool_or(is_resend) resent FROM teacher_invitation_deliveries delivery JOIN teacher_invitations invitation ON invitation.id=delivery.invitation_id WHERE invitation.email=$1", [concurrentEmail])).rows[0].resent);

  const registrationEmail = `new-teacher-${suffix}@integration.test`;
  const registrationInvite = await insertInvitation(registrationEmail, "available", process.env.INTEGRATION_LOG_PROBE_TOKEN);
  const getPage = await api(`/teacher-register?token=${encodeURIComponent(registrationInvite.token)}`, { headers: { Host: "attacker.example" } });
  assert.equal(getPage.response.status, 200);
  assert.equal(getPage.response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(getPage.text.includes(registrationInvite.token), false);
  assert.equal((await client.query("SELECT used_at FROM teacher_invitations WHERE id=$1", [registrationInvite.id])).rows[0].used_at, null);

  const simultaneousUse = await Promise.all([
    registerTeacher(registrationEmail, registrationInvite.token),
    registerTeacher(registrationEmail, registrationInvite.token),
  ]);
  assert.deepEqual(simultaneousUse.map((item) => item.response.status).sort(), [201, 400]);
  assert.equal((await client.query("SELECT count(*)::int count FROM users WHERE email=$1", [registrationEmail])).rows[0].count, 1);
  const completion = (await client.query("SELECT status,provider_message_id FROM teacher_invitation_deliveries WHERE invitation_id=$1 AND kind='registration_complete'", [registrationInvite.id])).rows[0];
  assert.equal(completion.status, "sent");
  assert.match(completion.provider_message_id, /^fake-/);

  const expiredEmail = `expired-student-${suffix}@integration.test`;
  const expired = await insertInvitation(expiredEmail, "expired");
  assert.equal((await registerTeacher(expiredEmail, expired.token)).json.error, commonError);
  const studentRegistration = await api("/api/auth/register", { method: "POST", body: { email: expiredEmail, password, name: "Expired Invite Student", role: "student" } });
  createdEmails.push(expiredEmail);
  assert.equal(studentRegistration.response.status, 201, studentRegistration.text);
  assert.equal(studentRegistration.json.user.role, "student");

  const revoked = await insertInvitation(`revoked-${suffix}@integration.test`, "revoked");
  assert.equal((await registerTeacher(revoked.email, revoked.token)).json.error, commonError);
  assert.equal((await registerTeacher(`invalid-${suffix}@integration.test`, randomBytes(32).toString("hex"))).json.error, commonError);

  const activeStudentBlock = await insertInvitation(`active-student-${suffix}@integration.test`);
  const blockedStudent = await api("/api/auth/register", { method: "POST", body: { email: activeStudentBlock.email, password, name: "Blocked Student", role: "student" } });
  assert.equal(blockedStudent.response.status, 400);
  assert.equal((await client.query("SELECT count(*)::int count FROM users WHERE email=$1", [activeStudentBlock.email])).rows[0].count, 0);

  const directTeacher = await api("/api/auth/register", { method: "POST", body: { email: `direct-${suffix}@integration.test`, password, name: "Direct Teacher", role: "teacher" } });
  const directAdmin = await api("/api/auth/register", { method: "POST", body: { email: `admin-direct-${suffix}@integration.test`, password, name: "Direct Admin", role: "admin" } });
  assert.equal(directTeacher.response.status, 400);
  assert.equal(directAdmin.response.status, 400);
  assert.equal((await registerTeacher(emails.student, randomBytes(32).toString("hex"))).json.error, commonError);
  assert.equal((await client.query("SELECT role FROM users WHERE id=$1", [ids.student])).rows[0].role, "student");

  const list = await api("/api/admin/teacher-invitations", { cookie: cookies.admin });
  const listText = JSON.stringify(list.json);
  assert.equal(list.response.status, 200);
  assert.equal(listText.includes("token_hash"), false);
  assert.equal(listText.includes("teacher-register?token"), false);
  assert.ok(list.json.invitations.some((item) => item.deliveryStatus === "sent" && item.providerMessageId?.startsWith("fake-")));

  const storedText = JSON.stringify((await client.query(`SELECT invitation.token_hash,audit.metadata,delivery.provider_message_id
    FROM teacher_invitations invitation
    LEFT JOIN auth_audit_logs audit ON audit.invitation_id=invitation.id
    LEFT JOIN teacher_invitation_deliveries delivery ON delivery.invitation_id=invitation.id
    WHERE invitation.created_by=$1`, [ids.admin])).rows);
  for (const token of knownTokens) assert.equal(storedText.includes(token), false);
  assert.equal(storedText.includes("teacher-register?token"), false);
  assert.equal(storedText.includes("attacker.example"), false);

  console.log("teacher invitation integration test passed");
} finally {
  try { await cleanup(); } finally { await client.end(); }
}
