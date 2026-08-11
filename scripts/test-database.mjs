export const TEST_DATABASE_MARKER = "coursework-manager:test-only";

export function requireTestDatabaseUrl(value = process.env.TEST_DATABASE_URL) {
  if (!value) throw new Error("TEST_DATABASE_URL is required; the normal DATABASE_URL is never accepted for integration tests");
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error("TEST_DATABASE_URL must be a valid PostgreSQL URL"); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("TEST_DATABASE_URL must use PostgreSQL");
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!database.endsWith("_test")) throw new Error(`refusing database '${database || "(empty)"}': integration database name must end with _test`);
  return { connectionString: value, database };
}

export async function assertMarkedTestDatabase(client, expectedDatabase) {
  const result = await client.query(`SELECT current_database() AS database,
    (SELECT description FROM pg_shdescription d JOIN pg_database db ON db.oid=d.objoid WHERE db.datname=current_database()) AS marker`);
  const row = result.rows[0];
  if (row?.database !== expectedDatabase) throw new Error(`connected database '${row?.database}' does not match '${expectedDatabase}'`);
  if (row?.marker !== TEST_DATABASE_MARKER) throw new Error(`refusing unmarked database '${expectedDatabase}': expected database comment '${TEST_DATABASE_MARKER}'`);
}
