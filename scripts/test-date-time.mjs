import assert from "node:assert/strict";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import pg from "pg";
import { assertMarkedTestDatabase, requireTestDatabaseUrl } from "./test-database.mjs";

const baseUrl = process.env.BASE_URL;
if (!baseUrl) throw new Error("BASE_URL is required");
const { connectionString, database } = requireTestDatabaseUrl();
const client = new pg.Client({ connectionString });
const suffix = randomUUID().slice(0, 8);
const userId = `date-student-${suffix}`;
const email = `date-${suffix}@integration.test`;
const password = `Date-${randomUUID()}`;

function hashPassword(value) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(value, salt, 64).toString("hex")}`;
}

async function request(path, { method = "GET", cookie, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { response, text: await response.text() };
}

await client.connect();
try {
  await assertMarkedTestDatabase(client, database);
  await client.query("INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,'Date Student','student','/avatars/student.svg','')", [userId, email, hashPassword(password)]);
  const login = await request("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(login.response.status, 200, login.text);
  const cookie = login.response.headers.get("set-cookie")?.split(";", 1)[0];
  assert.ok(cookie);

  const localOnly = await request("/api/calendar-events", {
    method: "POST",
    cookie,
    body: { title: "invalid local datetime", startsAt: "2028-02-29T09:00", endsAt: "2028-02-29T10:00", location: "" },
  });
  assert.equal(localOnly.response.status, 400);

  for (const [title, startsAt] of [
    ["non-leap February 29", "2027-02-29T09:00:00+09:00"],
    ["February 31", "2026-02-31T09:00:00+09:00"],
    ["hour 24", "2026-02-28T24:00:00+09:00"],
    ["offset hour 24", "2026-02-28T09:00:00+24:00"],
    ["offset minute 60", "2026-02-28T09:00:00+09:60"],
  ]) {
    const invalid = await request("/api/calendar-events", {
      method: "POST",
      cookie,
      body: { title, startsAt, endsAt: "2028-03-01T01:00:00.000Z", location: "" },
    });
    assert.equal(invalid.response.status, 400, `${title}: ${invalid.text}`);
  }
  assert.equal((await client.query("SELECT count(*)::int AS count FROM calendar_events WHERE user_id=$1", [userId])).rows[0].count, 0);

  const reversed = await request("/api/calendar-events", {
    method: "POST",
    cookie,
    body: { title: "invalid range", startsAt: "2028-02-29T01:00:00.000Z", endsAt: "2028-02-29T00:00:00.000Z", location: "" },
  });
  assert.equal(reversed.response.status, 400);

  const valid = await request("/api/calendar-events", {
    method: "POST",
    cookie,
    body: { title: "leap day", startsAt: "2028-02-29T00:15:00.000Z", endsAt: "2028-02-29T01:15:00.000Z", location: "Tokyo" },
  });
  assert.equal(valid.response.status, 201, valid.text);
  const row = (await client.query("SELECT starts_at,ends_at,pg_typeof(starts_at)::text AS starts_type FROM calendar_events WHERE user_id=$1", [userId])).rows[0];
  assert.equal(row.starts_at.toISOString(), "2028-02-29T00:15:00.000Z");
  assert.equal(row.ends_at.toISOString(), "2028-02-29T01:15:00.000Z");
  assert.equal(row.starts_type, "timestamp with time zone");
  console.log("DATE-001 calendar event integration test passed");
} finally {
  await client.query("DELETE FROM users WHERE id=$1", [userId]).catch(() => {});
  await client.end();
}
