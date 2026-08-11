import { describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "./test-database.mjs";

describe("test database guard", () => {
  it("accepts an explicitly named test database", () => {
    expect(requireTestDatabaseUrl("postgresql://user:pass@localhost:5433/coursework_test").database).toBe("coursework_test");
  });

  it.each([
    undefined,
    "postgresql://user:pass@localhost:5432/coursework",
    "postgresql://user:pass@localhost:5432/coursework-testing",
    "https://localhost/coursework_test",
    "not a url",
  ])("rejects an unconfirmed database URL: %s", (value) => {
    expect(() => requireTestDatabaseUrl(value)).toThrow();
  });
});
