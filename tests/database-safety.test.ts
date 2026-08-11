import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("database setup safety", () => {
  it("keeps normal setup free of demo credentials", async () => {
    const pkg = JSON.parse(await readFile(resolve("package.json"), "utf8")) as { scripts: Record<string,string> };
    expect(pkg.scripts["db:setup"]).toBe("npm run db:migrate");
    expect(pkg.scripts["db:seed"]).toBeUndefined();
    expect(pkg.scripts["db:seed:demo"]).toBeDefined();
    expect(pkg.scripts["db:bootstrap-admin"]).toBeDefined();
  });
});
