import { readdir,readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe,expect,it } from "vitest";
describe("database migrations",()=>{it("are ordered and define all core tables",async()=>{const files=(await readdir(resolve("migrations"))).filter((file)=>file.endsWith(".sql")).sort();expect(files).toEqual(["0001_initial_schema.sql","0002_indexes.sql"]);const sql=await readFile(resolve("migrations",files[0]),"utf8");for(const table of ["users","sessions","courses","course_members","tasks","submissions","study_groups","group_members","group_tasks","group_task_assignees","friendships"])expect(sql).toContain(`CREATE TABLE ${table}`);});});
