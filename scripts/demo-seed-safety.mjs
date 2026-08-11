export function assertDemoSeedAllowed(env = process.env) {
  if (env.NODE_ENV === "production") {
    throw new Error("demo seed is disabled when NODE_ENV=production");
  }
  if (!new Set(["development", "test"]).has(env.NODE_ENV)) {
    throw new Error("refusing demo seed: NODE_ENV must explicitly be development or test");
  }
  if (env.ALLOW_DEMO_SEED !== "true") {
    throw new Error("refusing demo seed: set ALLOW_DEMO_SEED=true in a non-production environment");
  }
}
