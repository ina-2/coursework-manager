import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import pg from "pg";

const connectionString = process.env.DATABASE_URL ?? "postgresql://coursework:coursework@localhost:5432/coursework";
const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const applied = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((row) => row.name));
  const files = (await readdir(resolve("migrations"))).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(resolve("migrations", file), "utf8");
    await client.query("BEGIN");
    try { await client.query(sql); await client.query("INSERT INTO schema_migrations(name) VALUES($1)",[file]); await client.query("COMMIT"); console.log(`applied ${file}`); }
    catch (error) { await client.query("ROLLBACK"); throw error; }
  }
} finally { await client.end(); }
