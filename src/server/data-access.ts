import "server-only";

import { randomUUID } from "node:crypto";
import { db } from "./database";
import type { Course, CourseworkTask, DashboardData, GroupTask, StudyGroup, TaskDraft, UserProfile } from "@/types/coursework";

type CourseRow = { id:string; name:string; short_name:string; color:string; soft_color:string; room:string; schedule:string };
type UserRow = { id:string; name:string; role:"student"|"teacher"; avatar_url:string; bio:string };

export function getDashboardData(user: UserProfile): DashboardData {
  const courseRows = db.prepare(user.role === "teacher"
    ? "SELECT c.* FROM courses c WHERE c.teacher_id=? ORDER BY c.name"
    : "SELECT c.* FROM courses c JOIN course_members cm ON cm.course_id=c.id WHERE cm.user_id=? ORDER BY c.name"
  ).all(user.id) as CourseRow[];
  const courseIds = courseRows.map((row) => row.id);
  const courses = courseRows.map((row) => ({ ...toCourse(row), memberIds: membersForCourse(row.id) }));
  if (!courseIds.length) return { currentUser:user, users:[user], courses:[], tasks:[], groups:[], groupTasks:[] };
  const placeholders = courseIds.map(() => "?").join(",");
  const taskRows = db.prepare(`SELECT t.*,s.text submission_text,s.score submission_score,s.submitted_at FROM tasks t LEFT JOIN submissions s ON s.task_id=t.id AND s.user_id=? WHERE t.course_id IN (${placeholders}) ORDER BY t.due_at`).all(user.id,...courseIds) as Record<string,unknown>[];
  const tasks: CourseworkTask[] = taskRows.map((row) => ({ id:String(row.id), title:String(row.title), courseId:String(row.course_id), dueAt:String(row.due_at), maxScore:Number(row.max_score), score: user.role === "teacher" ? (row.default_score === null ? undefined : Number(row.default_score)) : (row.submission_score === null || row.submission_score === undefined ? undefined : Number(row.submission_score)), status: row.submitted_at ? "submitted" : "todo", note: row.note ? String(row.note) : undefined, submissionText: row.submission_text ? String(row.submission_text) : undefined, submittedAt: row.submitted_at ? String(row.submitted_at) : undefined, createdAt:String(row.created_at) }));
  const groupRows = db.prepare(user.role === "teacher"
    ? `SELECT g.* FROM study_groups g JOIN courses c ON c.id=g.course_id WHERE c.teacher_id=?`
    : `SELECT g.* FROM study_groups g JOIN group_members gm ON gm.group_id=g.id WHERE gm.user_id=?`
  ).all(user.id) as {id:string;name:string;course_id:string;color:string}[];
  const groups: StudyGroup[] = groupRows.map((row) => ({ id:row.id,name:row.name,courseId:row.course_id,color:row.color,memberIds:membersForGroup(row.id) }));
  const groupTasks: GroupTask[] = groups.flatMap((group) => {
    const rows = db.prepare("SELECT * FROM group_tasks WHERE group_id=? ORDER BY due_at").all(group.id) as {id:string;group_id:string;title:string;due_at:string}[];
    return rows.map((row) => { const assigned = db.prepare("SELECT user_id,progress FROM group_task_assignees WHERE task_id=?").all(row.id) as {user_id:string;progress:number}[]; return { id:row.id,groupId:row.group_id,title:row.title,dueAt:row.due_at,assigneeIds:assigned.map((item)=>item.user_id),progressByUserId:Object.fromEntries(assigned.map((item)=>[item.user_id,item.progress])) }; });
  });
  const visibleUserIds = new Set([user.id,...courses.flatMap((course)=>course.memberIds),...groups.flatMap((group)=>group.memberIds)]);
  const users = [...visibleUserIds].map(getProfile).filter((profile): profile is UserProfile => Boolean(profile));
  return { currentUser:user,users,courses,tasks,groups,groupTasks };
}

export function createCourseForTeacher(user:UserProfile,input:Omit<Course,"id"|"memberIds">,studentIds:string[]) {
  assertTeacher(user); const id=randomUUID(); const valid=studentIds.filter((studentId)=>isStudent(studentId));
  db.exec("BEGIN"); try { db.prepare("INSERT INTO courses VALUES (?,?,?,?,?,?,?,?)").run(id,input.name,input.shortName,input.color,input.softColor,input.room,input.schedule,user.id); const add=db.prepare("INSERT INTO course_members VALUES (?,?)"); for(const studentId of valid)add.run(id,studentId); db.exec("COMMIT"); } catch(error){db.exec("ROLLBACK");throw error;} return id;
}
export function addCourseMember(user:UserProfile,courseId:string,studentId:string){assertCourseOwner(user,courseId);if(!isStudent(studentId))throw new Error("INVALID_STUDENT");db.prepare("INSERT OR IGNORE INTO course_members VALUES (?,?)").run(courseId,studentId);}
export function createAssignment(user:UserProfile,draft:TaskDraft){assertCourseOwner(user,draft.courseId);const id=randomUUID();db.prepare("INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?)").run(id,draft.title,draft.courseId,user.id,draft.dueAt,draft.maxScore,draft.score??null,draft.note??null,new Date().toISOString());return id;}
export function deleteAssignment(user:UserProfile,taskId:string){const task=db.prepare("SELECT course_id FROM tasks WHERE id=?").get(taskId)as{course_id:string}|undefined;if(!task)throw new Error("NOT_FOUND");assertCourseOwner(user,task.course_id);db.prepare("DELETE FROM tasks WHERE id=?").run(taskId);}
export function submitAssignment(user:UserProfile,taskId:string,text:string){if(user.role!=="student")throw new Error("FORBIDDEN");const access=db.prepare("SELECT 1 ok FROM tasks t JOIN course_members cm ON cm.course_id=t.course_id WHERE t.id=? AND cm.user_id=?").get(taskId,user.id);if(!access)throw new Error("FORBIDDEN");db.prepare("INSERT INTO submissions(task_id,user_id,text,submitted_at) VALUES (?,?,?,?) ON CONFLICT(task_id,user_id) DO UPDATE SET text=excluded.text,submitted_at=excluded.submitted_at").run(taskId,user.id,text,new Date().toISOString());}
export function addGroupMember(user:UserProfile,groupId:string,studentId:string){const allowed=db.prepare("SELECT 1 ok FROM study_groups g JOIN courses c ON c.id=g.course_id WHERE g.id=? AND (c.teacher_id=? OR EXISTS(SELECT 1 FROM group_members gm WHERE gm.group_id=g.id AND gm.user_id=?))").get(groupId,user.id,user.id);if(!allowed||!isStudent(studentId))throw new Error("FORBIDDEN");db.prepare("INSERT OR IGNORE INTO group_members VALUES (?,?)").run(groupId,studentId);}
export function createCollaborativeTask(user:UserProfile,groupId:string,title:string,dueAt:string,assigneeIds:string[]){if(!assigneeIds.length)throw new Error("ASSIGNEE_REQUIRED");const allowed=db.prepare("SELECT 1 ok FROM study_groups g JOIN courses c ON c.id=g.course_id WHERE g.id=? AND (c.teacher_id=? OR EXISTS(SELECT 1 FROM group_members gm WHERE gm.group_id=g.id AND gm.user_id=?))").get(groupId,user.id,user.id);if(!allowed)throw new Error("FORBIDDEN");const members=new Set(membersForGroup(groupId));if(assigneeIds.some((id)=>!members.has(id)))throw new Error("INVALID_ASSIGNEE");const id=randomUUID();db.exec("BEGIN");try{db.prepare("INSERT INTO group_tasks VALUES (?,?,?,?)").run(id,groupId,title,dueAt);const assign=db.prepare("INSERT INTO group_task_assignees VALUES (?,?,0)");for(const member of assigneeIds)assign.run(id,member);db.exec("COMMIT");}catch(error){db.exec("ROLLBACK");throw error;}return id;}
export function updateGroupProgress(user:UserProfile,taskId:string,targetUserId:string,progress:number){const teacher=db.prepare("SELECT 1 ok FROM group_tasks gt JOIN study_groups g ON g.id=gt.group_id JOIN courses c ON c.id=g.course_id WHERE gt.id=? AND c.teacher_id=?").get(taskId,user.id);if(user.id!==targetUserId&&!teacher)throw new Error("FORBIDDEN");db.prepare("UPDATE group_task_assignees SET progress=? WHERE task_id=? AND user_id=?").run(Math.max(0,Math.min(100,progress)),taskId,targetUserId);}
export function findVisibleProfile(viewer:UserProfile,targetId:string){if(viewer.id===targetId)return viewer;const related=db.prepare(`SELECT 1 ok WHERE EXISTS(SELECT 1 FROM course_members a JOIN course_members b ON b.course_id=a.course_id WHERE a.user_id=? AND b.user_id=?) OR EXISTS(SELECT 1 FROM courses c JOIN course_members cm ON cm.course_id=c.id WHERE c.teacher_id=? AND cm.user_id=?) OR EXISTS(SELECT 1 FROM group_members a JOIN group_members b ON b.group_id=a.group_id WHERE a.user_id=? AND b.user_id=?)`).get(viewer.id,targetId,viewer.id,targetId,viewer.id,targetId);return related?getProfile(targetId):null;}
export function findStudentById(id:string){const profile=getProfile(id);return profile?.role==="student"?profile:null;}

function toCourse(row:CourseRow):Omit<Course,"memberIds">{return{id:row.id,name:row.name,shortName:row.short_name,color:row.color,softColor:row.soft_color,room:row.room,schedule:row.schedule};}
function membersForCourse(id:string){return(db.prepare("SELECT user_id FROM course_members WHERE course_id=?").all(id)as{user_id:string}[]).map((row)=>row.user_id);}
function membersForGroup(id:string){return(db.prepare("SELECT user_id FROM group_members WHERE group_id=?").all(id)as{user_id:string}[]).map((row)=>row.user_id);}
function getProfile(id:string){const row=db.prepare("SELECT id,name,role,avatar_url,bio FROM users WHERE id=?").get(id)as UserRow|undefined;return row?{id:row.id,name:row.name,role:row.role,avatarUrl:row.avatar_url,bio:row.bio}:null;}
function isStudent(id:string){return Boolean(db.prepare("SELECT 1 ok FROM users WHERE id=? AND role='student'").get(id));}
function assertTeacher(user:UserProfile){if(user.role!=="teacher")throw new Error("FORBIDDEN");}
function assertCourseOwner(user:UserProfile,courseId:string){assertTeacher(user);if(!db.prepare("SELECT 1 ok FROM courses WHERE id=? AND teacher_id=?").get(courseId,user.id))throw new Error("FORBIDDEN");}
