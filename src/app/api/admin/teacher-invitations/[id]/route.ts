import { getCurrentUser } from "@/server/auth";
import { revokeTeacherInvitation } from "@/server/teacher-invitations";
import { apiError } from "@/server/http";

export async function DELETE(_request:Request,context:{params:Promise<{id:string}>}){try{const{id}=await context.params;await revokeTeacherInvitation(await getCurrentUser(),id);return Response.json({ok:true});}catch(error){if(error instanceof Error&&error.message==="NOT_FOUND")return Response.json({error:"NOT_FOUND"},{status:404});if(error instanceof Error&&error.message==="INVITATION_NOT_AVAILABLE")return Response.json({error:"INVITATION_NOT_AVAILABLE"},{status:409});return apiError(error);}}
