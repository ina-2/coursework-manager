import { spawn } from "node:child_process";
import { withConditionalCleanup } from "./conditional-cleanup.mjs";

const testUrl = "postgresql://coursework_test:coursework_test@127.0.0.1:5433/coursework_test";

function run(args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(args[0], args.slice(1), { stdio: "inherit", env: { ...process.env, ...env } });
    child.once("error", reject);
    child.once("exit", (code, signal) => code === 0 ? resolve() : reject(new Error(`${args.join(" ")} failed (${signal ?? code})`)));
  });
}

function isTestContainerRunning() {
  return new Promise((resolve) => {
    const child = spawn("docker", ["compose", "--profile", "test", "ps", "--status", "running", "--quiet", "postgres-test"], { stdio: ["ignore", "pipe", "ignore"] });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.once("error", () => resolve(false));
    child.once("exit", (code) => resolve(code === 0 && output.trim().length > 0));
  });
}

await withConditionalCleanup({
  start: () => run(["docker", "compose", "--profile", "test", "up", "--detach", "--wait", "postgres-test"]),
  isStarted: isTestContainerRunning,
  work: () => run([process.execPath, "scripts/verify-integration.mjs"], { TEST_DATABASE_URL: testUrl }),
  cleanup: () => run(["docker", "compose", "--profile", "test", "rm", "--stop", "--force", "postgres-test"]),
  onCleanupError: (error) => console.error("test container cleanup also failed; preserving the original error:", error),
});
