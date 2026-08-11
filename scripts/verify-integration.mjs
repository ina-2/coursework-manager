import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import pg from "pg";
import { assertMarkedTestDatabase, requireTestDatabaseUrl } from "./test-database.mjs";

const { connectionString, database } = requireTestDatabaseUrl();

function run(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env: { ...process.env, ...env } });
    child.once("error", reject);
    child.once("exit", (code, signal) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")} failed (${signal ?? code})`)));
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
      const response = await fetch(`${baseUrl}/api/bootstrap`);
      if (response.status === 401) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("application server did not become ready within 30 seconds");
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  child.kill("SIGTERM");
  await Promise.race([once(child, "exit"), new Promise((resolve) => setTimeout(resolve, 5_000))]);
  if (child.exitCode === null) {
    child.kill("SIGKILL");
    await once(child, "exit");
  }
}

const client = new pg.Client({ connectionString });
await client.connect();
try { await assertMarkedTestDatabase(client, database); } finally { await client.end(); }

await run(process.execPath, ["scripts/migrate.mjs"], { DATABASE_URL: connectionString });
await run(process.execPath, ["scripts/test-admin-bootstrap.mjs"], { TEST_DATABASE_URL: connectionString });
const port = await availablePort();
const baseUrl = `http://127.0.0.1:${port}`;
const logProbeToken = randomBytes(32).toString("hex");
let serverOutput = "";
const server = spawn("npm", ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", String(port)], {
  stdio: ["inherit", "pipe", "pipe"],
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
  await waitForServer(baseUrl, server);
  await run(process.execPath, ["scripts/test-submission-permissions.mjs"], { TEST_DATABASE_URL: connectionString, BASE_URL: baseUrl });
  await run(process.execPath, ["scripts/test-date-time.mjs"], { TEST_DATABASE_URL: connectionString, BASE_URL: baseUrl });
  await run(process.execPath, ["scripts/test-teacher-invitations.mjs"], {
    TEST_DATABASE_URL: connectionString,
    BASE_URL: baseUrl,
    INTEGRATION_LOG_PROBE_TOKEN: logProbeToken,
  });
  assert.equal(serverOutput.includes(logProbeToken), false, "teacher invitation token was written to application server output");
  console.log("integration verification passed");
} finally {
  await stopServer(server);
}
