import pg from "pg";
import { requireTestDatabaseUrl, TEST_DATABASE_MARKER } from "./test-database.mjs";

const { connectionString, database } = requireTestDatabaseUrl();
const client = new pg.Client({ connectionString });
await client.connect();
try {
  const current = (await client.query("SELECT current_database() AS database")).rows[0]?.database;
  if (current !== database) throw new Error(`connected database '${current}' does not match '${database}'`);
  const safeDatabase = database.replaceAll('"', '""');
  const safeMarker = TEST_DATABASE_MARKER.replaceAll("'", "''");
  await client.query(`COMMENT ON DATABASE "${safeDatabase}" IS '${safeMarker}'`);
  console.log(`marked ${database} as test-only`);
} finally {
  await client.end();
}
