import "server-only";

import { randomUUID } from "node:crypto";
import type { QueryResultRow } from "pg";
import { query, withTransaction } from "./database";
import type { Course, CourseworkTask, DashboardData, GroupTask, StudyGroup, TaskDraft, UserProfile } from "@/types/coursework";

type CourseRow = { id:string; name:string; short_name:string; color:string; soft_color:string; room:string; schedule:string };
type UserRow = { id:string; name:string; role:"student"|"teacher"; avatar_url:string; bio:string };
type Runner = { query<T extends QueryResultRow>(text:string, values?:unknown[]):Promise<{rows:T[]}> };

export async function getDashboardData(user:UserProfile):Promise<DashboardData>{
  const courseRows=await query<CourseRow>(user.role==="teacher"
    ? "SELECT c.* FROM courses c WHERE c.teacher_id=$1 ORDER BY c.name"
    : "SELECT c.* FROM courses c JOIN course_members cm ON cm.course_id=c.id WHERE cm.user_id=$1 ORDER BY c.name",[user.id]);
  const courseIds=courseRows.map((row)=>row.id);
  const memberships=courseIds.length?await query<{course_id:string;user_id:string}>("SELECT course_id,user_id FROM course_members WHERE course_id=ANY($1::text[])",[courseIds]):[];
  const courses=courseRows.map((row)=>({...toCourse(row),memberIds:memberships.filter((item)=>item.course_id===row.id).map((item)=>item.user_id)}));
  const taskRows=courseIds.length?await query<Record<string,unknown>>(`SELECT t.*,s.text submission_text,s.score submission_score,s.submitted_at
    FROM tasks t LEFT JOIN submissions s ON s.task_id=t.id AND s.user_id=$1
    WHERE t.course_id=ANY($2::text[]) ORDER BY t.due_at`,[user.id,courseIds]):[];
  const tasks:CourseworkTask[]=taskRows.map((row)=>({
    id:String(row.id),title:String(row.title),courseId:String(row.course_id),dueAt:toIso(row.due_at),maxScore:Number(row.max_score),
    score:user.role==="teacher"?(row.default_score==null?undefined:Number(row.default_score)):(row.submission_score==null?undefined:Number(row.submission_score)),
    status:row.submitted_at?"submitted":"todo",note:row.note?String(row.note):undefined,submissionText:row.submission_text?String(row.submission_text):undefined,
    submittedAt:row.submitted_at?toIso(row.submitted_at):undefined,createdAt:toIso(row.created_at),
  }));
  const groupRows=await query<{id:string;name:string;course_id:string;color:string}>(user.role==="teacher"
    ? "SELECT g.* FROM study_groups g JOIN courses c ON c.id=g.course_id WHERE c.teacher_id=$1 ORDER BY g.name"
    : "SELECT g.* FROM study_groups g JOIN group_members gm ON gm.group_id=g.id WHERE gm.user_id=$1 ORDER BY g.name",[user.id]);
  const groupIds=groupRows.map((row)=>row.id);
  const groupMemberships=groupIds.length?await query<{group_id:string;user_id:string}>("SELECT group_id,user_id FROM group_members WHERE group_id=ANY($1::text[])",[groupIds]):[];
  const groups:StudyGroup[]=groupRows.map((row)=>({id:row.id,name:row.name,courseId:row.course_id,color:row.color,memberIds:groupMemberships.filter((item)=>item.group_id===row.id).map((item)=>item.user_id)}));
  const groupTaskRows=groupIds.length?await query<{id:string;group_id:string;title:string;due_at:unknown}>("SELECT * FROM group_tasks WHERE group_id=ANY($1::text[]) ORDER BY due_at",[groupIds]):[];
  const groupTaskIds=groupTaskRows.map((row)=>row.id);
  const assignees=groupTaskIds.length?await query<{task_id:string;user_id:string;progress:number}>("SELECT task_id,user_id,progress FROM group_task_assignees WHERE task_id=ANY($1::text[])",[groupTaskIds]):[];
  const groupTasks:GroupTask[]=groupTaskRows.map((row)=>{const assigned=assignees.filter((item)=>item.task_id===row.id);return{id:row.id,groupId:row.group_id,title:row.title,dueAt:toIso(row.due_at),assigneeIds:assigned.map((item)=>item.user_id),progressByUserId:Object.fromEntries(assigned.map((item)=>[item.user_id,item.progress]))};});
  const friends=await listFriends(user.id);
  const visibleUserIds=[...new Set([user.id,...courses.flatMap((course)=>course.memberIds),...groups.flatMap((group)=>group.memberIds),...friends.map((friend)=>friend.id)])];
  const users=visibleUserIds.length?(await query<UserRow>("SELECT id,name,role,avatar_url,bio FROM users WHERE id=ANY($1::text[])",[visibleUserIds])).map(toProfile):[user];
  return{currentUser:user,users,courses,tasks,groups,groupTasks,friends};
}

export async function createCourseForTeacher(user:UserProfile,input:Omit<Course,"id"|"memberIds">,studentIds:string[]){
  assertTeacher(user);const id=randomUUID();
  await withTransaction(async(client)=>{const valid=await validStudentIds(client,studentIds);await client.query("INSERT INTO courses(id,name,short_name,color,soft_color,room,schedule,teacher_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[id,input.name,input.shortName,input.color,input.softColor,input.room,input.schedule,user.id]);for(const studentId of valid)await client.query("INSERT INTO course_members(course_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[id,studentId]);});return id;
}
export async function addCourseMember(user:UserProfile,courseId:string,studentId:string){await assertCourseOwner(user,courseId);if(!(await isStudent(studentId)))throw new Error("INVALID_STUDENT");await query("INSERT INTO course_members(course_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[courseId,studentId]);}
export async function createAssignment(user:UserProfile,draft:TaskDraft){await assertCourseOwner(user,draft.courseId);const id=randomUUID();await query("INSERT INTO tasks(id,title,course_id,creator_id,due_at,max_score,default_score,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[id,draft.title,draft.courseId,user.id,draft.dueAt,draft.maxScore,draft.score??null,draft.note??null]);return id;}
export async function deleteAssignment(user:UserProfile,taskId:string){const [task]=await query<{course_id:string}>("SELECT course_id FROM tasks WHERE id=$1",[taskId]);if(!task)throw new Error("NOT_FOUND");await assertCourseOwner(user,task.course_id);await query("DELETE FROM tasks WHERE id=$1",[taskId]);}
export async function submitAssignment(user:UserProfile,taskId:string,text:string){if(user.role!=="student")throw new Error("FORBIDDEN");const [access]=await query("SELECT 1 FROM tasks t JOIN course_members cm ON cm.course_id=t.course_id WHERE t.id=$1 AND cm.user_id=$2",[taskId,user.id]);if(!access)throw new Error("FORBIDDEN");await query("INSERT INTO submissions(task_id,user_id,text,submitted_at) VALUES($1,$2,$3,now()) ON CONFLICT(task_id,user_id) DO UPDATE SET text=EXCLUDED.text,submitted_at=EXCLUDED.submitted_at",[taskId,user.id,text]);}
export async function createStudyGroup(user:UserProfile,courseId:string,name:string,color:string,studentIds:string[]){await assertCourseAccess(user,courseId);const id=randomUUID();await withTransaction(async(client)=>{const requested=[...new Set([...studentIds,...(user.role==="student"?[user.id]:[])])];const {rows:valid}=requested.length?await client.query<{id:string}>("SELECT u.id FROM users u JOIN course_members cm ON cm.user_id=u.id WHERE u.role='student' AND cm.course_id=$1 AND u.id=ANY($2::text[])",[courseId,requested]):{rows:[]};await client.query("INSERT INTO study_groups(id,name,course_id,color) VALUES($1,$2,$3,$4)",[id,name,courseId,color]);for(const member of valid)await client.query("INSERT INTO group_members(group_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[id,member.id]);});return id;}
export async function addGroupMember(user:UserProfile,groupId:string,studentId:string){if(!(await canManageGroup(user,groupId)))throw new Error("FORBIDDEN");const eligible=await query("SELECT 1 FROM study_groups g JOIN course_members cm ON cm.course_id=g.course_id JOIN users u ON u.id=cm.user_id WHERE g.id=$1 AND u.id=$2 AND u.role='student'",[groupId,studentId]);if(!eligible.length)throw new Error("STUDENT_NOT_IN_COURSE");await query("INSERT INTO group_members(group_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[groupId,studentId]);}
export async function createCollaborativeTask(user:UserProfile,groupId:string,title:string,dueAt:string,assigneeIds:string[]){if(!assigneeIds.length)throw new Error("ASSIGNEE_REQUIRED");if(!(await canManageGroup(user,groupId)))throw new Error("FORBIDDEN");const members=new Set(await membersForGroup(groupId));if(assigneeIds.some((id)=>!members.has(id)))throw new Error("INVALID_ASSIGNEE");const id=randomUUID();await withTransaction(async(client)=>{await client.query("INSERT INTO group_tasks(id,group_id,title,due_at) VALUES($1,$2,$3,$4)",[id,groupId,title,dueAt]);for(const memberId of assigneeIds)await client.query("INSERT INTO group_task_assignees(task_id,user_id,progress) VALUES($1,$2,0)",[id,memberId]);});return id;}
export async function updateGroupProgress(user:UserProfile,taskId:string,targetUserId:string,progress:number){const [teacher]=await query("SELECT 1 FROM group_tasks gt JOIN study_groups g ON g.id=gt.group_id JOIN courses c ON c.id=g.course_id WHERE gt.id=$1 AND c.teacher_id=$2",[taskId,user.id]);if(user.id!==targetUserId&&!teacher)throw new Error("FORBIDDEN");const rows=await query("UPDATE group_task_assignees SET progress=$1 WHERE task_id=$2 AND user_id=$3 RETURNING task_id",[Math.max(0,Math.min(100,progress)),taskId,targetUserId]);if(!rows.length)throw new Error("NOT_FOUND");}
export async function findVisibleProfile(viewer:UserProfile,targetId:string){if(viewer.id===targetId)return viewer;const [related]=await query(`SELECT 1 WHERE EXISTS(SELECT 1 FROM course_members a JOIN course_members b ON b.course_id=a.course_id WHERE a.user_id=$1 AND b.user_id=$2) OR EXISTS(SELECT 1 FROM courses c JOIN course_members cm ON cm.course_id=c.id WHERE c.teacher_id=$1 AND cm.user_id=$2) OR EXISTS(SELECT 1 FROM group_members a JOIN group_members b ON b.group_id=a.group_id WHERE a.user_id=$1 AND b.user_id=$2) OR EXISTS(SELECT 1 FROM friendships WHERE user_id=$1 AND friend_id=$2)`,[viewer.id,targetId]);return related?getProfile(targetId):null;}
export async function findStudentById(id:string){const profile=await getProfile(id);return profile?.role==="student"?profile:null;}
export async function listFriends(userId:string){const rows=await query<UserRow>("SELECT u.id,u.name,u.role,u.avatar_url,u.bio FROM friendships f JOIN users u ON u.id=f.friend_id WHERE f.user_id=$1 ORDER BY u.name",[userId]);return rows.map(toProfile);}

function toCourse(row:CourseRow):Omit<Course,"memberIds">{return{id:row.id,name:row.name,shortName:row.short_name,color:row.color,softColor:row.soft_color,room:row.room,schedule:row.schedule};}
function toProfile(row:UserRow):UserProfile{return{id:row.id,name:row.name,role:row.role,avatarUrl:row.avatar_url,bio:row.bio};}
function toIso(value:unknown){return value instanceof Date?value.toISOString():String(value);}
async function getProfile(id:string){const [row]=await query<UserRow>("SELECT id,name,role,avatar_url,bio FROM users WHERE id=$1",[id]);return row?toProfile(row):null;}
async function isStudent(id:string){return Boolean((await query("SELECT 1 FROM users WHERE id=$1 AND role='student'",[id])).length);}
async function membersForGroup(id:string){return(await query<{user_id:string}>("SELECT user_id FROM group_members WHERE group_id=$1",[id])).map((row)=>row.user_id);}
async function validStudentIds(runner:Runner,ids:string[]){if(!ids.length)return[];const {rows}=await runner.query<{id:string}>("SELECT id FROM users WHERE role='student' AND id=ANY($1::text[])",[[...new Set(ids)]]);return rows.map((row)=>row.id);}
function assertTeacher(user:UserProfile){if(user.role!=="teacher")throw new Error("FORBIDDEN");}
async function assertCourseOwner(user:UserProfile,courseId:string){assertTeacher(user);if(!(await query("SELECT 1 FROM courses WHERE id=$1 AND teacher_id=$2",[courseId,user.id])).length)throw new Error("FORBIDDEN");}
async function assertCourseAccess(user:UserProfile,courseId:string){const rows=await query("SELECT 1 FROM courses c WHERE c.id=$1 AND (c.teacher_id=$2 OR EXISTS(SELECT 1 FROM course_members cm WHERE cm.course_id=c.id AND cm.user_id=$2))",[courseId,user.id]);if(!rows.length)throw new Error("FORBIDDEN");}
async function canManageGroup(user:UserProfile,groupId:string){return Boolean((await query("SELECT 1 FROM study_groups g JOIN courses c ON c.id=g.course_id WHERE g.id=$1 AND (c.teacher_id=$2 OR EXISTS(SELECT 1 FROM group_members gm WHERE gm.group_id=g.id AND gm.user_id=$2))",[groupId,user.id])).length);}
