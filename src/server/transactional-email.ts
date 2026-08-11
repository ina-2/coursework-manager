import "server-only";

import { randomUUID } from "node:crypto";
import { validateAppBaseUrl } from "@/services/teacher-invitation-email";

export type TransactionalEmail = {
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
  tracking: { clicks: false; opens: false };
};

export function getTransactionalEmailSettings() {
  const appBaseUrl = validateAppBaseUrl(requireSetting("APP_BASE_URL"), process.env.NODE_ENV);
  return {
    appBaseUrl,
    appName: process.env.APP_NAME?.trim() || "CampusFlow",
    schoolName: requireSetting("SCHOOL_NAME"),
    fromEmail: requireSetting("INVITATION_FROM_EMAIL"),
    supportEmail: requireSetting("SUPPORT_EMAIL"),
  };
}

export async function sendTransactionalEmail(message: TransactionalEmail) {
  const transport = process.env.TRANSACTIONAL_EMAIL_TRANSPORT;
  if (transport !== "fake") throw new Error("TRANSACTIONAL_EMAIL_PROVIDER_NOT_CONFIGURED");
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_FAKE_EMAIL_TRANSPORT !== "true") {
    throw new Error("FAKE_EMAIL_TRANSPORT_NOT_ALLOWED");
  }
  if (process.env.FAKE_EMAIL_FAIL_RECIPIENT?.trim().toLowerCase() === message.to.trim().toLowerCase()) {
    throw new Error("FAKE_EMAIL_DELIVERY_FAILED");
  }
  if (message.tracking.clicks !== false || message.tracking.opens !== false) {
    throw new Error("EMAIL_TRACKING_MUST_BE_DISABLED");
  }
  return { providerMessageId: `fake-${randomUUID()}` };
}

function requireSetting(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}
