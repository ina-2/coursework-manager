import { getCurrentUser } from "@/server/auth";
import { issueTeacherInvitation, listTeacherInvitations } from "@/server/teacher-invitations";
import { apiError } from "@/server/http";

export async function GET(){try{return Response.json({invitations:await listTeacherInvitations(await getCurrentUser())},{headers:{"Cache-Control":"private, no-store"}});}catch(error){return apiError(error);}}
export async function POST(request:Request){try{const body=await request.json() as {email?:string};if(!body.email)throw new Error("INVALID_EMAIL");return Response.json(await issueTeacherInvitation(await getCurrentUser(),body.email),{status:201,headers:{"Cache-Control":"private, no-store"}});}catch(error){if(error instanceof Error&&error.message==="EMAIL_ALREADY_REGISTERED")return Response.json({error:"登録済みのメールアドレスには教師招待を発行できません。"},{status:409});if(error instanceof Error&&error.message==="EMAIL_DELIVERY_FAILED")return Response.json({error:"招待メールを送信できませんでした。時間をおいて再発行してください。"},{status:502});return apiError(error);}}
