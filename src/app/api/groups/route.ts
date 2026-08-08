import { requireUser } from "@/server/auth";
import { createStudyGroup } from "@/server/data-access";
import { apiError } from "@/server/http";

export async function POST(request:Request){
  try{
    const user=await requireUser();
    const body=await request.json() as {courseId?:string;name?:string;color?:string;studentIds?:string[]};
    if(!body.courseId||!body.name?.trim())throw new Error("INVALID_GROUP");
    const id=await createStudyGroup(user,body.courseId,body.name.trim(),body.color??"#7c3aed",body.studentIds??[]);
    return Response.json({id},{status:201});
  }catch(error){return apiError(error);}
}
