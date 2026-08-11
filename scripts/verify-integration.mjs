import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import pg from "pg";
import { assertMarkedTestDatabase, requireTestDatabaseUrl } from "./test-database.mjs";

const { connectionString, database } = requireTestDatabaseUrl();
const COMMAND_TIMEOUT_MS = 120_000;
const SERVER_STOP_TIMEOUT_MS = 5_000;

function run(label, command, args, env = {}, timeoutMs = COMMAND_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env: { ...process.env, ...env } });
    const startedAt = Date.now();
    let settled = false;
    console.log(`[integration] starting: ${label}`);

    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else {
        console.log(`[integration] completed: ${label} (${Date.now() - startedAt}ms)`);
        resolve();
      }
    };
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
      finish(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.once("error", (error) => finish(error));
    child.once("exit", (code, signal) => finish(code === 0 ? undefined : new Error(`${label} failed (${signal ?? code})`)));
  });
}

async function availablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 3100;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(baseUrl, child) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`application server exited before becoming ready (${child.exitCode})`);
    try {
      const response = await fetch(`${baseUrl}/api/bootstrap`, { signal: AbortSignal.timeout(2_000) });
      if (response.status === 401) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("application server did not become ready within 30 seconds");
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  signalServer(child, "SIGTERM");
  if (await waitForExit(child, SERVER_STOP_TIMEOUT_MS)) return;
  signalServer(child, "SIGKILL");
  if (!(await waitForExit(child, SERVER_STOP_TIMEOUT_MS))) throw new Error("application server did not stop after SIGKILL");
}

function waitForExit(child, timeoutMs) {
  if (child.exitCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    let finished = false;
    const complete = (exited) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      child.off("exit", onExit);
      resolve(exited);
    };
    const onExit = () => complete(true);
    const timeout = setTimeout(() => complete(false), timeoutMs);
    child.once("exit", onExit);
    if (child.exitCode !== null) complete(true);
  });
}

function signalServer(child, signal) {
  try {
    if (process.platform !== "win32" && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ESRCH")) throw error;
  }
}

const client = new pg.Client({ connectionString });
await client.connect();
try { await assertMarkedTestDatabase(client, database); } finally { await client.end(); }

await run("database migration", process.execPath, ["scripts/migrate.mjs"], { DATABASE_URL: connectionString });
await run("admin bootstrap integration test", process.execPath, ["scripts/test-admin-bootstrap.mjs"], { TEST_DATABASE_URL: connectionString });
const port = await availablePort();
const baseUrl = `http://127.0.0.1:${port}`;
const logProbeToken = randomBytes(32).toString("hex");
let serverOutput = "";
const server = spawn("npm", ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", String(port)], {
  detached: process.platform !== "win32",
  stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env,
    DATABASE_URL: connectionString,
    NEXT_TELEMETRY_DISABLED: "1",
    APP_BASE_URL: baseUrl,
    APP_NAME: "CampusFlow Test",
    SCHOOL_NAME: "Integration School",
    INVITATION_FROM_EMAIL: "no-reply@integration.test",
    SUPPORT_EMAIL: "support@integration.test",
    TRANSACTIONAL_EMAIL_TRANSPORT: "fake",
    ALLOW_FAKE_EMAIL_TRANSPORT: "true",
    FAKE_EMAIL_FAIL_RECIPIENT: "delivery-fail@integration.test",
  },
});
for (const stream of [server.stdout, server.stderr]) {
  stream.on("data", (chunk) => {
    const output = chunk.toString();
    serverOutput = `${serverOutput}${output}`.slice(-200_000);
    process.stdout.write(output);
  });
}

try {
  console.log(`[integration] starting application server at ${baseUrl}`);
  await waitForServer(baseUrl, server);
  console.log("[integration] application server is ready");
  await run("submission permission integration test", process.execPath, ["scripts/test-submission-permissions.mjs"], { TEST_DATABASE_URL: connectionString, BASE_URL: baseUrl });
  await run("date and time integration test", process.execPath, ["scripts/test-date-time.mjs"], { TEST_DATABASE_URL: connectionString, BASE_URL: baseUrl });
  await run("teacher invitation integration test", process.execPath, ["scripts/test-teacher-invitations.mjs"], {
    TEST_DATABASE_URL: connectionString,
    BASE_URL: baseUrl,
    INTEGRATION_LOG_PROBE_TOKEN: logProbeToken,
  });
  assert.equal(serverOutput.includes(logProbeToken), false, "teacher invitation token was written to application server output");
  console.log("integration verification passed");
} finally {
  console.log("[integration] stopping application server");
  await stopServer(server);
  console.log("[integration] application server stopped");
}
