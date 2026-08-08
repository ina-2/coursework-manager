import "server-only";

import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const databasePath = process.env.DATABASE_PATH ?? join(process.cwd(), "data", "coursework.db");
mkdirSync(dirname(databasePath), { recursive: true });

const globalDatabase = globalThis as typeof globalThis & { courseworkDb?: DatabaseSync };
export const db = globalDatabase.courseworkDb ?? new DatabaseSync(databasePath);
if (process.env.NODE_ENV !== "production") globalDatabase.courseworkDb = db;

db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
    name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','teacher')),
    avatar_url TEXT NOT NULL, bio TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, short_name TEXT NOT NULL, color TEXT NOT NULL,
    soft_color TEXT NOT NULL, room TEXT NOT NULL, schedule TEXT NOT NULL,
    teacher_id TEXT NOT NULL REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS course_members (
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY(course_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    creator_id TEXT NOT NULL REFERENCES users(id), due_at TEXT NOT NULL, max_score INTEGER NOT NULL,
    default_score INTEGER, note TEXT, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS submissions (
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL DEFAULT '', score INTEGER, submitted_at TEXT,
    PRIMARY KEY(task_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS study_groups (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    color TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS group_members (
    group_id TEXT NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY(group_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS group_tasks (
    id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    title TEXT NOT NULL, due_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS group_task_assignees (
    task_id TEXT NOT NULL REFERENCES group_tasks(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
    PRIMARY KEY(task_id,user_id)
  );
`);

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

const userCount = db.prepare("SELECT COUNT(*) count FROM users").get() as { count: number };
if (userCount.count === 0) seedDatabase();

function seedDatabase() {
  const insertUser = db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?,?)");
  insertUser.run("stu-inagaki-01", "student@example.com", hashPassword("Student123!"), "稲垣 俊介", "student", "/avatars/student.svg", "Web開発とデータ分析を勉強しています。");
  insertUser.run("tch-sato-01", "teacher@example.com", hashPassword("Teacher123!"), "佐藤 美咲", "teacher", "/avatars/teacher.svg", "情報科学科でWebデザインを担当しています。");
  insertUser.run("stu-aoki-02", "aoki@example.com", hashPassword("Password123!"), "青木 葵", "student", "/avatars/member-a.svg", "UIデザインが好きです。");
  insertUser.run("stu-kato-03", "kato@example.com", hashPassword("Password123!"), "加藤 蓮", "student", "/avatars/member-b.svg", "統計とプログラミングを学習中です。");
  insertUser.run("stu-mori-04", "mori@example.com", hashPassword("Password123!"), "森 結衣", "student", "/avatars/member-c.svg", "英語プレゼンを頑張っています。");

  const insertCourse = db.prepare("INSERT INTO courses VALUES (?,?,?,?,?,?,?,?)");
  insertCourse.run("data-science", "データサイエンス概論", "DS", "#337a69", "#dff1eb", "3号館 301", "月曜 2限", "tch-sato-01");
  insertCourse.run("web-design", "Webデザイン演習", "WD", "#d27956", "#f9e9df", "情報演習室 B", "火曜 3限", "tch-sato-01");
  insertCourse.run("economics", "ミクロ経済学", "ME", "#687cb0", "#e7eaf6", "講義棟 204", "木曜 1限", "tch-sato-01");
  insertCourse.run("english", "Academic English", "AE", "#a06992", "#f2e5ef", "2号館 105", "金曜 2限", "tch-sato-01");
  const addMember = db.prepare("INSERT INTO course_members VALUES (?,?)");
  for (const [course, members] of Object.entries({
    "data-science": ["stu-inagaki-01","stu-aoki-02","stu-kato-03","stu-mori-04"],
    "web-design": ["stu-inagaki-01","stu-aoki-02","stu-kato-03"],
    economics: ["stu-inagaki-01","stu-kato-03"], english: ["stu-inagaki-01","stu-mori-04"],
  })) for (const member of members) addMember.run(course, member);

  const insertTask = db.prepare("INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?)");
  const taskRows = [
    ["task-1","回帰分析レポート","data-science","2026-08-10T23:59",100,82,"考察を800字以上でまとめる"],
    ["task-2","ポートフォリオサイト制作","web-design","2026-08-13T17:00",50,null,"レスポンシブ対応を含む"],
    ["task-3","第6章 練習問題","economics","2026-08-16T12:00",20,null,null],
    ["task-4","Presentation outline","english","2026-08-20T15:00",30,null,null],
    ["task-5","散布図の読み取り課題","data-science","2026-08-06T23:59",20,18,null],
  ];
  for (const [id,title,course,due,max,score,note] of taskRows) insertTask.run(id,title,course,"tch-sato-01",due,max,score,note,"2026-08-01T00:00:00.000Z");
  db.prepare("INSERT INTO submissions VALUES (?,?,?,?,?)").run("task-5","stu-inagaki-01","提出済みの回答",18,"2026-08-06T10:00:00.000Z");

  const insertGroup = db.prepare("INSERT INTO study_groups VALUES (?,?,?,?)");
  insertGroup.run("group-web-a","Web制作 Aチーム","web-design","#d27956"); insertGroup.run("group-data-b","分析演習 Bチーム","data-science","#337a69");
  const addGroupMember = db.prepare("INSERT INTO group_members VALUES (?,?)");
  for (const id of ["stu-inagaki-01","stu-aoki-02","stu-kato-03"]) addGroupMember.run("group-web-a",id);
  for (const id of ["stu-inagaki-01","stu-mori-04"]) addGroupMember.run("group-data-b",id);
  const addGroupTask = db.prepare("INSERT INTO group_tasks VALUES (?,?,?,?)");
  addGroupTask.run("group-task-1","group-web-a","トップページ実装","2026-08-12T18:00"); addGroupTask.run("group-task-2","group-web-a","ユーザーテスト","2026-08-18T17:00"); addGroupTask.run("group-task-3","group-data-b","分析データの前処理","2026-08-15T20:00");
  const assign = db.prepare("INSERT INTO group_task_assignees VALUES (?,?,?)");
  assign.run("group-task-1","stu-inagaki-01",65); assign.run("group-task-1","stu-aoki-02",80); assign.run("group-task-2","stu-aoki-02",40); assign.run("group-task-2","stu-kato-03",25); assign.run("group-task-3","stu-inagaki-01",50); assign.run("group-task-3","stu-mori-04",70);
}
