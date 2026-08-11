import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("teacher registration page security", () => {
  it("suppresses query-string request logs and sends no referrer", async () => {
    const config = await readFile(resolve("next.config.ts"), "utf8");
    const page = await readFile(resolve("src/app/teacher-register/page.tsx"), "utf8");
    const proxy = await readFile(resolve("src/proxy.ts"), "utf8");
    expect(config).toContain("incomingRequests");
    expect(config).toContain("/\\/teacher-register/");
    expect(config).toContain('value: "no-referrer"');
    expect(page).toContain('referrer: "no-referrer"');
    expect(proxy).toContain("httpOnly: true");
    expect(proxy).toContain('sameSite: "strict"');
    expect(proxy).toContain('searchParams.delete("token")');
  });
});
