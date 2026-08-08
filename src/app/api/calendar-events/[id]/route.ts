import{requireUser}from"@/server/auth";import{deleteCalendarEvent}from"@/server/data-access";import{apiError}from"@/server/http";
export async function DELETE(_request:Request,context:RouteContext<"/api/calendar-events/[id]">){try{const user=await requireUser();const{id}=await context.params;await deleteCalendarEvent(user,id);return Response.json({ok:true});}catch(error){return apiError(error);}}
