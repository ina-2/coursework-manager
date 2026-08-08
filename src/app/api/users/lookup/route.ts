import { requireUser } from "@/server/auth";
import { findStudentById } from "@/server/data-access";
import { apiError } from "@/server/http";

export async function GET(request:Request){
  try{
    await requireUser();
    const id=new URL(request.url).searchParams.get("id")?.trim();
    if(!id)return Response.json({error:"IDを入力してください。"},{status:400});
    const profile=await findStudentById(id);
    return profile?Response.json(profile):Response.json({error:"学生が見つかりません。"},{status:404});
  }catch(error){return apiError(error);}
}
