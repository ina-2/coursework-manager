import { CourseworkDashboard } from "@/components/coursework-dashboard";
import { LoginScreen } from "@/components/login-screen";
import { getCurrentUser } from "@/server/auth";
import { getDashboardData } from "@/server/data-access";
import { AdminDashboard } from "@/components/admin-dashboard";
import { listTeacherInvitations } from "@/server/teacher-invitations";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) return <LoginScreen />;
  if (user.role === "admin") return <AdminDashboard currentUser={user} initialInvitations={await listTeacherInvitations(user)} />;
  return <CourseworkDashboard initialData={await getDashboardData(user)} initialNow={new Date().toISOString()} />;
}
