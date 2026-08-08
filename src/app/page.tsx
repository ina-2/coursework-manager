import { CourseworkDashboard } from "@/components/coursework-dashboard";
import { LoginScreen } from "@/components/login-screen";
import { getCurrentUser } from "@/server/auth";
import { getDashboardData } from "@/server/data-access";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) return <LoginScreen />;
  return <CourseworkDashboard initialData={await getDashboardData(user)} />;
}
