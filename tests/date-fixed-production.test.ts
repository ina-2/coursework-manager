import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("DATE-001 production current-time guard", () => {
  it("does not use a fixed 2026-08 date as the current time in production date UI", () => {
    const files = [
      "src/components/coursework-dashboard.tsx",
      "src/services/coursework-service.ts",
      "src/services/calendar-service.ts",
      "src/services/date-time-service.ts",
    ];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/2026年\s*8月|2026-08/);
    }
  });
});
