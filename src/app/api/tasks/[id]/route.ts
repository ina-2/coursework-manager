import { requireUser } from "@/server/auth"; import { deleteAssignment } from "@/server/data-access"; import { apiError } from "@/server/http";
export async function DELETE(_request:Request,context:RouteContext<"/api/tasks/[id]">){try{const user=await requireUser();const {id}=await context.params;deleteAssignment(user,id);return Response.json({ok:true});}catch(error){return apiError(error);}}
