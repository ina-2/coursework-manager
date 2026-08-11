import { describe, expect, it } from "vitest";
import { assertDemoSeedAllowed } from "./demo-seed-safety.mjs";

describe("demo seed safety", () => {
  it("requires explicit opt-in", () => {
    expect(() => assertDemoSeedAllowed({ NODE_ENV: "development" })).toThrow("ALLOW_DEMO_SEED=true");
  });

  it("refuses production even with opt-in", () => {
    expect(() => assertDemoSeedAllowed({ NODE_ENV: "production", ALLOW_DEMO_SEED: "true" })).toThrow("disabled");
  });

  it("refuses an unspecified environment even with opt-in", () => {
    expect(() => assertDemoSeedAllowed({ ALLOW_DEMO_SEED: "true" })).toThrow("NODE_ENV must explicitly");
  });

  it("allows explicit non-production demo setup", () => {
    expect(() => assertDemoSeedAllowed({ NODE_ENV: "development", ALLOW_DEMO_SEED: "true" })).not.toThrow();
  });
});
