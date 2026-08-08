import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const sqlitePath=resolve(process.env.SQLITE_PATH??"data/coursework.db");
if(!existsSync(sqlitePath))throw new Error(`SQLite file not found: ${sqlitePath}`);
const sqlite=new DatabaseSync(sqlitePath,{readOnly:true});
const client=new pg.Client({connectionString:process.env.DATABASE_URL??"postgresql://coursework:coursework@localhost:5432/coursework"});
const tables=["users","courses","course_members","tasks","submissions","study_groups","group_members","group_tasks","group_task_assignees","friendships"];
await client.connect();
try{
  await client.query("BEGIN");
  for(const table of tables){
    const exists=sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table);
    if(!exists)continue;
    const target=(await client.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position",[table])).rows.map((row)=>row.column_name);
    const source=sqlite.prepare(`PRAGMA table_info(${table})`).all().map((row)=>row.name);
    const columns=target.filter((column)=>source.includes(column));
    if(!columns.length)continue;
    const rows=sqlite.prepare(`SELECT ${columns.map((column)=>`"${column}"`).join(",")} FROM "${table}"`).all();
    const placeholders=columns.map((_,index)=>`$${index+1}`).join(",");
    for(const row of rows)await client.query(`INSERT INTO "${table}"(${columns.map((column)=>`"${column}"`).join(",")}) VALUES(${placeholders}) ON CONFLICT DO NOTHING`,columns.map((column)=>row[column]));
    console.log(`imported ${rows.length} rows: ${table}`);
  }
  await client.query("COMMIT");
}catch(error){await client.query("ROLLBACK");throw error;}finally{sqlite.close();await client.end();}
