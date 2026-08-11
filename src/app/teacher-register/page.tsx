import Link from "next/link";
import type { Metadata } from "next";
import { getCurrentUser } from "@/server/auth";
import { TeacherRegistration } from "@/components/teacher-registration";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

export default async function TeacherRegisterPage() {
  const user = await getCurrentUser();
  if (user) return <main><p>教師の新規登録はログアウトした状態で行ってください。</p><Link href="/">ホームへ戻る</Link></main>;
  return <TeacherRegistration />;
}
