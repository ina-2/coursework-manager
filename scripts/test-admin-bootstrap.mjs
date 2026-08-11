import assert from "node:assert/strict";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import pg from "pg";
import { assertMarkedTestDatabase, requireTestDatabaseUrl } from "./test-database.mjs";

const { connectionString, database } = requireTestDatabaseUrl();
const email = `bootstrap-${randomUUID().slice(0, 8)}@integration.test`;
const password = `Bootstrap-${randomUUID()}`;
const name = "Bootstrap Admin";
const client = new pg.Client({ connectionString });

function runBootstrap() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["scripts/bootstrap-admin.mjs"], {
      env: {
        ...process.env,
        DATABASE_URL: connectionString,
        BOOTSTRAP_ADMIN_EMAIL: email,
        BOOTSTRAP_ADMIN_PASSWORD: password,
        BOOTSTRAP_ADMIN_NAME: name,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    child.once("error", reject);
    child.once("exit", (code) => resolve({ code, output }));
  });
}

function passwordMatches(encoded) {
  const [salt, stored] = encoded.split(":");
  const expected = Buffer.from(stored, "hex");
  const candidate = scryptSync(password, salt, 64);
  return expected.length === candidate.length && timingSafeEqual(expected, candidate);
}

await client.connect();
try {
  await assertMarkedTestDatabase(client, database);
  assert.equal((await runBootstrap()).code, 0);
  const row = (await client.query("SELECT id,email,password_hash,name,role FROM users WHERE email=$1", [email])).rows[0];
  assert.equal(row.role, "admin");
  assert.equal(row.name, name);
  assert.notEqual(row.password_hash, password);
  assert.equal(passwordMatches(row.password_hash), true);
  const second = await runBootstrap();
  assert.notEqual(second.code, 0);
  assert.match(second.output, /one-time only/);
  console.log("admin bootstrap integration test passed");
} finally {
  await client.query("DELETE FROM users WHERE email=$1", [email]).catch(() => {});
  await client.end();
}
