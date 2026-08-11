import { createSession, registerTeacherUser } from "@/server/auth";
import { apiError } from "@/server/http";
import { cookies } from "next/headers";

const INVITATION_COOKIE = "teacher_invitation_token";

export async function POST(request: Request) {
  try {
    const input = await request.json() as { email: string; password: string; name: string };
    const store = await cookies();
    const user = await registerTeacherUser({ ...input, invitationToken: store.get(INVITATION_COOKIE)?.value ?? "" });
    await createSession(user.id);
    store.delete(INVITATION_COOKIE);
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
