import { randomBytes,scryptSync } from "node:crypto";
import pg from "pg";
import { assertDemoSeedAllowed } from "./demo-seed-safety.mjs";
assertDemoSeedAllowed();
const connectionString=process.env.DATABASE_URL??"postgresql://coursework:coursework@localhost:5432/coursework";const client=new pg.Client({connectionString});
function hash(password){const salt=randomBytes(16).toString("hex");return`${salt}:${scryptSync(password,salt,64).toString("hex")}`;}
await client.connect();
try{
  const count=Number((await client.query("SELECT COUNT(*) count FROM users")).rows[0].count);
  if(count){console.log("seed skipped: users already exist");}
  else{
    await client.query("BEGIN");
    const users=[["adm-school-01","admin@example.com","Admin123!","学校 管理者","admin","/avatars/teacher.svg","学校アカウントと教師招待を管理します。"],["stu-inagaki-01","student@example.com","Student123!","稲垣 俊介","student","/avatars/student.svg","Web開発とデータ分析を勉強しています。"],["tch-sato-01","teacher@example.com","Teacher123!","佐藤 美咲","teacher","/avatars/teacher.svg","情報科学科でWebデザインを担当しています。"],["stu-aoki-02","aoki@example.com","Password123!","青木 葵","student","/avatars/member-a.svg","UIデザインが好きです。"],["stu-kato-03","kato@example.com","Password123!","加藤 蓮","student","/avatars/member-b.svg","統計とプログラミングを学習中です。"],["stu-mori-04","mori@example.com","Password123!","森 結衣","student","/avatars/member-c.svg","英語プレゼンを頑張っています。"]];
    for(const user of users)await client.query("INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,$4,$5,$6,$7)",[user[0],user[1],hash(user[2]),...user.slice(3)]);
    const courses=[["data-science","データサイエンス概論","DS","#337a69","#dff1eb","3号館 301","月曜 2限"],["web-design","Webデザイン演習","WD","#d27956","#f9e9df","情報演習室 B","火曜 3限"],["economics","ミクロ経済学","ME","#687cb0","#e7eaf6","講義棟 204","木曜 1限"],["english","Academic English","AE","#a06992","#f2e5ef","2号館 105","金曜 2限"]];
    for(const course of courses)await client.query("INSERT INTO courses VALUES($1,$2,$3,$4,$5,$6,$7,'tch-sato-01')",course);
    const membership={"data-science":["stu-inagaki-01","stu-aoki-02","stu-kato-03","stu-mori-04"],"web-design":["stu-inagaki-01","stu-aoki-02","stu-kato-03"],economics:["stu-inagaki-01","stu-kato-03"],english:["stu-inagaki-01","stu-mori-04"]};
    for(const[course,members]of Object.entries(membership))for(const id of members)await client.query("INSERT INTO course_members VALUES($1,$2)",[course,id]);
    const tasks=[["task-ds-report","データ可視化レポート","data-science","2026-08-11T23:59:00+09:00",100,"公開データを使って考察してください。"],["task-web-prototype","Webプロトタイプ提出","web-design","2026-08-15T23:59:00+09:00",100,"レスポンシブ画面を提出してください。"],["task-econ","需要曲線の演習","economics","2026-08-18T18:00:00+09:00",50,"演習問題1〜5を解答してください。"]];
    for(const task of tasks)await client.query("INSERT INTO tasks(id,title,course_id,creator_id,due_at,max_score,note) VALUES($1,$2,$3,'tch-sato-01',$4,$5,$6)",task);
    await client.query("INSERT INTO submissions(task_id,user_id,text,submitted_at) VALUES('task-web-prototype','stu-inagaki-01','プロトタイプを提出します。','2026-08-07T15:00:00+09:00')");
    await client.query("INSERT INTO study_groups(id,name,course_id,color,created_by) VALUES('group-data-lab','データ分析ラボ','data-science','#337a69','stu-inagaki-01'),('group-web-team','UI改善チーム','web-design','#d27956','stu-aoki-02')");
    for(const id of ["stu-inagaki-01","stu-aoki-02","stu-kato-03"])await client.query("INSERT INTO group_members VALUES('group-data-lab',$1)",[id]);
    for(const id of ["stu-inagaki-01","stu-aoki-02"])await client.query("INSERT INTO group_members VALUES('group-web-team',$1)",[id]);
    await client.query("INSERT INTO group_tasks(id,group_id,title,due_at) VALUES('group-task-analysis','group-data-lab','分析方針をまとめる','2026-08-20T18:00:00+09:00')");
    await client.query("INSERT INTO group_task_assignees(task_id,user_id,progress) VALUES('group-task-analysis','stu-inagaki-01',40),('group-task-analysis','stu-aoki-02',70)");
    await client.query("INSERT INTO friendships(user_id,friend_id) VALUES ('stu-inagaki-01','stu-aoki-02'),('stu-aoki-02','stu-inagaki-01'),('stu-inagaki-01','stu-kato-03'),('stu-kato-03','stu-inagaki-01'),('tch-sato-01','stu-aoki-02'),('tch-sato-01','stu-kato-03'),('tch-sato-01','stu-mori-04')");
    await client.query("COMMIT");console.log("seed complete");
  }
}catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}finally{await client.end();}
