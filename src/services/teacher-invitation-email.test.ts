import { describe, expect, it } from "vitest";
import { buildTeacherInvitationUrl, renderTeacherInvitationEmail, validateAppBaseUrl } from "./teacher-invitation-email";

describe("teacher invitation email", () => {
  it("builds the link only from the configured base URL", () => {
    const token = "secret-token";
    const url = buildTeacherInvitationUrl(validateAppBaseUrl("https://campus.example/app", "production"), token);
    expect(url).toBe("https://campus.example/app/teacher-register?token=secret-token");
    expect(url).not.toContain("attacker.example");
  });

  it("rejects non-HTTPS production URLs", () => {
    expect(() => validateAppBaseUrl("http://campus.example", "production")).toThrow("HTTPS");
  });

  it("escapes user-controlled HTML and provides both message bodies", () => {
    const content = renderTeacherInvitationEmail({
      appName: "CampusFlow",
      schoolName: "<School & Co>",
      administratorName: '<img src=x onerror="alert(1)">',
      supportEmail: "support@example.test",
      invitationUrl: "https://campus.example/teacher-register?token=secret",
    });
    expect(content.html).toContain("&lt;School &amp; Co&gt;");
    expect(content.html).not.toContain("<img");
    expect(content.html).toContain("72時間");
    expect(content.text).toContain("心当たりがない場合");
    expect(content.subject).not.toContain("\n");
  });
});
