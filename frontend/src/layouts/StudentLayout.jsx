import {
  BookOpen, BrainCircuit, ClipboardCheck, FileSearch, FileText,
  GraduationCap, LayoutDashboard, Library, LineChart, Trophy,
} from "lucide-react";
import AppLayout from "./AppLayout";

const navigation = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/student/courses", label: "Browse courses", icon: Library },
  { to: "/student/my-courses", label: "My courses", icon: BookOpen },
  { to: "/student/assignments", label: "Assignments", icon: ClipboardCheck },
  { to: "/student/quizzes", label: "Quizzes", icon: Trophy },
  { to: "/student/progress", label: "Progress report", icon: LineChart },
  { to: "/student/ai-tutor", label: "AI Tutor", icon: BrainCircuit },
  { to: "/student/pdf-chat", label: "PDF Chat", icon: FileSearch },
  { to: "/student/notes-summarizer", label: "Notes summarizer", icon: FileText },
  { to: "/student/study-planner", label: "Study planner", icon: GraduationCap },
];

export default function StudentLayout() {
  return <AppLayout navigation={navigation} />;
}
