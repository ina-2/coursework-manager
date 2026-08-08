import { createSession, verifyCredentials } from "@/server/auth";
import { apiError } from "@/server/http";

export async function POST(request: Request) {
  try { const body=await request.json() as {email?:string;password?:string}; if(!body.email||!body.password)return Response.json({error:"メールアドレスとパスワードを入力してください。"},{status:400}); const user=await verifyCredentials(body.email,body.password); if(!user)return Response.json({error:"メールアドレスまたはパスワードが違います。"},{status:401}); await createSession(user.id); return Response.json({user}); } catch(error){return apiError(error);}
}
