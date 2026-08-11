import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import pg from "pg";

const email = (process.env.BOOTSTRAP_ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "";
const name = (process.env.BOOTSTRAP_ADMIN_NAME ?? "").trim();
if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("BOOTSTRAP_ADMIN_EMAIL must be a valid email address");
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
  throw new Error("BOOTSTRAP_ADMIN_PASSWORD must contain letters and numbers and be at least 10 characters");
}
if (name.length < 2) throw new Error("BOOTSTRAP_ADMIN_NAME must contain at least 2 characters");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required for admin bootstrap");
const client = new pg.Client({ connectionString });
const salt = randomBytes(16).toString("hex");
const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended('coursework-manager:bootstrap-admin', 0))");
  if ((await client.query("SELECT 1 FROM users WHERE role='admin' LIMIT 1")).rowCount) {
    throw new Error("an admin account already exists; bootstrap is one-time only");
  }
  if ((await client.query("SELECT 1 FROM users WHERE email=$1", [email])).rowCount) {
    throw new Error("the bootstrap email is already registered");
  }
  await client.query(
    "INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,$4,'admin','/avatars/teacher.svg','')",
    [`adm-${randomUUID().slice(0, 8)}`, email, passwordHash, name],
  );
  await client.query("COMMIT");
  console.log(`initial admin created for ${email}`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
