import {
  Activity, BarChart3, BookOpen, Bot, GraduationCap, LayoutDashboard,
  Settings, ShieldCheck, UserRound, Users,
} from "lucide-react";
import AppLayout from "./AppLayout";

const navigation = [
  { to: "/super-admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/super-admin/admins", label: "Administrators", icon: ShieldCheck },
  { to: "/super-admin/users", label: "All users", icon: Users },
  { to: "/super-admin/teachers", label: "Teachers", icon: GraduationCap },
  { to: "/super-admin/students", label: "Students", icon: UserRound },
  { to: "/super-admin/courses", label: "Courses", icon: BookOpen },
  { to: "/super-admin/reports", label: "System reports", icon: BarChart3 },
  { to: "/super-admin/ai-usage", label: "AI usage", icon: Bot },
  { to: "/super-admin/activity-logs", label: "Activity logs", icon: Activity },
  { to: "/super-admin/settings", label: "Settings", icon: Settings },
];

export default function SuperAdminLayout() {
  return <AppLayout navigation={navigation} />;
}
