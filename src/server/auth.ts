import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { query, withTransaction } from "./database";
import type { UserProfile,UserRole } from "@/types/coursework";
import { hashPassword, passwordMatches, validateRegistration, validateTeacherRegistration, type RegistrationInput, type TeacherRegistrationInput } from "@/services/auth-service";
import { lockAccountEmail, registerInvitedTeacher } from "./teacher-invitations";

const SESSION_COOKIE="coursework_session";const SESSION_SECONDS=60*60*24*7;
type UserRow={id:string;email:string;password_hash:string;name:string;role:UserRole;avatar_url:string;bio:string};
export async function registerUser(input:RegistrationInput){const errors=validateRegistration(input);if(errors.length)throw new Error(errors[0]);const email=input.email.trim().toLowerCase();const id=`stu-${randomUUID().slice(0,8)}`;const avatar="/avatars/student.svg";await withTransaction(async(client)=>{await lockAccountEmail(client,email);if((await client.query("SELECT 1 FROM users WHERE email=$1",[email])).rowCount)throw new Error("このメールアドレスは登録済みです。");if((await client.query("SELECT 1 FROM teacher_invitations WHERE email=$1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at>now()",[email])).rowCount)throw new Error("このメールアドレスは公開登録に使用できません。");await client.query("INSERT INTO users(id,email,password_hash,name,role,avatar_url,bio) VALUES($1,$2,$3,$4,'student',$5,'')",[id,email,hashPassword(input.password),input.name.trim(),avatar]);});return{id,name:input.name.trim(),role:"student",avatarUrl:avatar,bio:""} satisfies UserProfile;}
export async function registerTeacherUser(input:TeacherRegistrationInput){const errors=validateTeacherRegistration(input);if(errors.length)throw new Error(errors[0]);return registerInvitedTeacher({email:input.email.trim().toLowerCase(),passwordHash:hashPassword(input.password),name:input.name.trim()},input.invitationToken.trim());}
export async function verifyCredentials(email:string,password:string){const [user]=await query<UserRow>("SELECT * FROM users WHERE email=$1",[email.trim().toLowerCase()]);if(!user||!passwordMatches(password,user.password_hash))return null;return toProfile(user);}
export async function createSession(userId:string){const token=randomBytes(32).toString("hex");const expires=new Date(Date.now()+SESSION_SECONDS*1000);await query("INSERT INTO sessions(id,user_id,expires_at) VALUES($1,$2,$3)",[token,userId,expires]);(await cookies()).set(SESSION_COOKIE,token,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:SESSION_SECONDS});}
export async function deleteSession(){const store=await cookies();const token=store.get(SESSION_COOKIE)?.value;if(token)await query("DELETE FROM sessions WHERE id=$1",[token]);store.delete(SESSION_COOKIE);}
export async function getCurrentUser():Promise<UserProfile|null>{const token=(await cookies()).get(SESSION_COOKIE)?.value;if(!token)return null;const[row]=await query<UserRow>("SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.id=$1 AND s.expires_at>now()",[token]);return row?toProfile(row):null;}
export async function requireUser(){const user=await getCurrentUser();if(!user)throw new Error("UNAUTHENTICATED");return user;}
function toProfile(row:UserRow):UserProfile{return{id:row.id,name:row.name,role:row.role,avatarUrl:row.avatar_url,bio:row.bio};}
