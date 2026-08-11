import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const INVITATION_COOKIE = "teacher_invitation_token";

export function proxy(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.next();
  const cleanUrl = request.nextUrl.clone();
  cleanUrl.searchParams.delete("token");
  const response = NextResponse.redirect(cleanUrl);
  if (/^[a-f0-9]{64}$/.test(token)) {
    response.cookies.set(INVITATION_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/teacher-registration",
      maxAge: 15 * 60,
    });
  }
  return response;
}

export const config = { matcher: "/teacher-register" };
