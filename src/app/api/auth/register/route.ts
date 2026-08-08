import {createSession,registerUser}from"@/server/auth";import{apiError}from"@/server/http";
export async function POST(request:Request){try{const input=await request.json();const user=await registerUser(input);await createSession(user.id);return Response.json({user},{status:201});}catch(error){return apiError(error);}}
