import { requireUser } from "@/server/auth";
import { getDashboardData } from "@/server/data-access";
import { apiError } from "@/server/http";
export async function GET(){try{return Response.json(await getDashboardData(await requireUser()));}catch(error){return apiError(error);}}
