import assert from "node:assert/strict";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import pg from "pg";
import { assertMarkedTestDatabase, requireTestDatabaseUrl } from "./test-database.mjs";

const baseUrl = process.env.BASE_URL;
if (!baseUrl) throw new Error("BASE_URL is required; use npm run verify:integration to start and stop the test server automatically");
const { connectionString, database } = requireTestDatabaseUrl();
const password = `Integration-${randomUUID()}`;
const suffix = randomUUID().slice(0, 8);
const ids = {
  owner: `stu-owner-${suffix}`,
  peer: `stu-peer-${suffix}`,
  outsider: `stu-out-${suffix}`,
  teacher: `tch-owner-${suffix}`,
  otherTeacher: `tch-other-${suffix}`,
  admin: `adm-${suffix}`,
  course: `course-${suffix}`,
  task: `task-${suffix}`,
  ownerFile: `file-owner-${suffix}`,
  peerFile: `file-peer-${suffix}`,
};
const emails = Object.fromEntries(
  ["owner", "peer", "outsider", "teacher", "otherTeacher", "admin"].map((key) => [key, `${key.toLowerCase()}-${suffix}@integration.test`]),
);
const client = new pg.Client({ connectionString });
const bootstrapCacheControls = [];

function hash(value) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(value, salt, 64).toString("hex")}`;
}

async function login(email) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200, `login failed for ${email}: ${await response.text()}`);
  const cookie = response.headers.get("set-cookie")?.split(";", 1)[0];
  assert.ok(cookie, `session cookie missing for ${email}`);
  return cookie;
}

async function bootstrap(cookie) {
  const response = await fetch(`${baseUrl}/api/bootstrap`, { headers: { Cookie: cookie } });
  if (response.status !== 200) throw new Error(`bootstrap failed (${response.status}): ${await response.text()}`);
  bootstrapCacheControls.push(response.headers.get("cache-control") ?? "");
  return response.json();
}

async function getFile(fileId, cookie) {
  return fetch(`${baseUrl}/api/submissions/files/${fileId}`, {
    headers: cookie ? { Cookie: cookie } : {},
  });
}

async function createFixtures() {
  await client.query("BEGIN");
  try {
    const users = [
      [ids.owner, emails.owner, "Owner Student", "student"],
      [ids.peer, emails.peer, "Peer Student", "student"],
      [ids.outsider, emails.outsider, "Outside Student", "student"],
      [ids.teacher, emails.teacher, "Assigned Teacher", "teacher"],
      [ids.otherTeacher, emails.otherTeacher, "Other Teacher", "teacher"],
      [ids.admin, emails.admin, "School Admin", "admin"],
    ];
    for (const [id, email, name, role] of users) {
      await client.query(
        "INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,$4,$5,$6,'')",
        [id, email, hash(password), name, role, role === "teacher" ? "/avatars/teacher.svg" : "/avatars/student.svg"],
      );
    }
    await client.query(
      "INSERT INTO courses(id,name,short_name,color,soft_color,room,schedule,teacher_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
      [ids.course, "Permission Integration Course", "PIC", "#123456", "#eeeeee", "Test Room", "Test Schedule", ids.teacher],
    );
    await client.query("INSERT INTO course_members(course_id,user_id) VALUES($1,$2),($1,$3)", [ids.course, ids.owner, ids.peer]);
    await client.query(
      "INSERT INTO tasks(id,title,course_id,creator_id,due_at,max_score,note) VALUES($1,$2,$3,$4,$5,$6,$7)",
      [ids.task, "Permission Integration Task", ids.course, ids.teacher, new Date(Date.now() + 86_400_000), 100, "Ephemeral integration fixture"],
    );
    await client.query(
      "INSERT INTO submissions(task_id,user_id,text,submitted_at) VALUES($1,$2,$3,now()),($1,$4,$5,now())",
      [ids.task, ids.owner, `owner-secret-${suffix}`, ids.peer, `peer-secret-${suffix}`],
    );
    await client.query(
      "INSERT INTO submission_files(id,task_id,user_id,filename,content_type,size,content) VALUES($1,$2,$3,$4,$5,$6,$7),($8,$2,$9,$10,$5,$11,$12)",
      [
        ids.ownerFile, ids.task, ids.owner, `owner-${suffix}.txt`, "text/plain", Buffer.byteLength(`owner-file-${suffix}`), Buffer.from(`owner-file-${suffix}`),
        ids.peerFile, ids.peer, `peer-${suffix}.txt`, Buffer.byteLength(`peer-file-${suffix}`), Buffer.from(`peer-file-${suffix}`),
      ],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function cleanup() {
  await client.query("BEGIN");
  await client.query("DELETE FROM courses WHERE id=$1", [ids.course]);
  await client.query("DELETE FROM users WHERE id=ANY($1::text[])", [[ids.owner, ids.peer, ids.outsider, ids.teacher, ids.otherTeacher, ids.admin]]);
  await client.query("COMMIT");
}

try {
  await client.connect();
  await assertMarkedTestDatabase(client, database);
  await createFixtures();
  const cookies = {
    owner: await login(emails.owner),
    peer: await login(emails.peer),
    outsider: await login(emails.outsider),
    teacher: await login(emails.teacher),
    otherTeacher: await login(emails.otherTeacher),
    admin: await login(emails.admin),
  };

  const ownerData = await bootstrap(cookies.owner);
  const peerData = await bootstrap(cookies.peer);
  const outsiderData = await bootstrap(cookies.outsider);
  const teacherData = await bootstrap(cookies.teacher);
  const otherTeacherData = await bootstrap(cookies.otherTeacher);
  const adminData = await bootstrap(cookies.admin);

  const ownerSubmissions = ownerData.submissions.filter((item) => item.taskId === ids.task);
  const peerSubmissions = peerData.submissions.filter((item) => item.taskId === ids.task);
  const teacherSubmissions = teacherData.submissions.filter((item) => item.taskId === ids.task);
  assert.deepEqual(ownerSubmissions.map((item) => item.userId), [ids.owner]);
  assert.deepEqual(peerSubmissions.map((item) => item.userId), [ids.peer]);
  assert.deepEqual(teacherSubmissions.map((item) => item.userId).sort(), [ids.owner, ids.peer].sort());
  assert.equal(outsiderData.submissions.some((item) => item.taskId === ids.task), false);
  assert.equal(otherTeacherData.submissions.some((item) => item.taskId === ids.task), false);
  assert.equal(JSON.stringify(adminData).includes(ids.task), false);

  const peerPayload = JSON.stringify(peerData);
  assert.equal(peerPayload.includes(`owner-secret-${suffix}`), false);
  assert.equal(peerPayload.includes(ids.ownerFile), false);
  assert.equal(peerPayload.includes(`owner-${suffix}.txt`), false);

  for (const cacheControl of bootstrapCacheControls) {
    assert.match(cacheControl, /private/i);
    assert.match(cacheControl, /no-store/i);
  }

  const ownerFile = await getFile(ids.ownerFile, cookies.owner);
  assert.equal(ownerFile.status, 200);
  assert.equal(await ownerFile.text(), `owner-file-${suffix}`);
  assert.equal((await getFile(ids.ownerFile, cookies.teacher)).status, 200);
  assert.equal((await getFile(ids.ownerFile, cookies.peer)).status, 404);
  assert.equal((await getFile(ids.ownerFile, cookies.outsider)).status, 404);
  assert.equal((await getFile(ids.ownerFile, cookies.otherTeacher)).status, 404);
  assert.equal((await getFile(ids.ownerFile, cookies.admin)).status, 404);
  assert.equal((await getFile(ids.ownerFile)).status, 401);
  assert.equal((await getFile(ids.peerFile, cookies.peer)).status, 200);

  console.log("submission permission integration test passed");
} finally {
  if (client._connected) {
    try { await cleanup(); } catch (error) { console.error("fixture cleanup failed", error); }
    await client.end();
  }
}
