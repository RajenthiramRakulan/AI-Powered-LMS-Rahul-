import {
  BookOpen, BrainCircuit, ClipboardCheck, ClipboardList, FilePlus2,
  GraduationCap, LayoutDashboard, MessageSquareText, Sparkles, Trophy,
} from "lucide-react";
import AppLayout from "./AppLayout";

const navigation = [
  { to: "/teacher/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/teacher/courses", label: "My courses", icon: BookOpen },
  { to: "/teacher/courses/create", label: "Create course", icon: GraduationCap },
  { to: "/teacher/lessons", label: "Lessons & materials", icon: BookOpen },
  { to: "/teacher/assignments/create", label: "Create assignment", icon: FilePlus2 },
  { to: "/teacher/submissions", label: "Submissions", icon: ClipboardCheck },
  { to: "/teacher/quizzes/create", label: "Create quiz", icon: ClipboardList },
  { to: "/teacher/quiz-attempts", label: "Quiz attempts", icon: Trophy },
  { to: "/teacher/ai-question-generator", label: "AI questions", icon: Sparkles },
  { to: "/teacher/ai-assignment-feedback", label: "AI feedback", icon: MessageSquareText },
  { to: "/ai-tutor", label: "AI Studio", icon: BrainCircuit },
];

export default function TeacherLayout() {
  return <AppLayout navigation={navigation} />;
}
