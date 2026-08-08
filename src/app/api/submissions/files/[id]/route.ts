import { requireUser } from "@/server/auth";
import { getSubmissionFile } from "@/server/data-access";
import { apiError } from "@/server/http";

export async function GET(_request:Request,context:{params:Promise<{id:string}>}){
  try{
    const user=await requireUser();const{id}=await context.params;const file=await getSubmissionFile(user,id);
    if(!file)return Response.json({error:"NOT_FOUND"},{status:404});
    const safeName=file.filename.replace(/[\r\n"]/g,"_");
    return new Response(new Uint8Array(file.content),{headers:{"Content-Type":file.content_type,"Content-Length":String(file.size),"Content-Disposition":`inline; filename*=UTF-8''${encodeURIComponent(safeName)}`,"Content-Security-Policy":"sandbox","X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
  }catch(error){return apiError(error);}
}
