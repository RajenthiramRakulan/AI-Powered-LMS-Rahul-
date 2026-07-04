import {
  BarChart3, Bell, BookOpen, GraduationCap, LayoutDashboard, Users,
} from "lucide-react";
import AppLayout from "./AppLayout";

const navigation = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/teachers", label: "Teachers", icon: GraduationCap },
  { to: "/admin/students", label: "Students", icon: Users },
  { to: "/admin/courses", label: "Courses", icon: BookOpen },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
];

export default function AdminLayout() {
  return <AppLayout navigation={navigation} />;
}
