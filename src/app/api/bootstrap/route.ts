import { requireUser } from "@/server/auth";
import { getDashboardData } from "@/server/data-access";
import { apiError } from "@/server/http";
export async function GET(){try{const user=await requireUser();const data=user.role==="admin"?{kind:"admin",currentUser:user}:await getDashboardData(user);return Response.json(data,{headers:{"Cache-Control":"private, no-store"}});}catch(error){return apiError(error);}}
