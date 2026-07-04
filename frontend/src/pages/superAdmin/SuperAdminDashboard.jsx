import { Activity, BookOpen, Bot, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import {
  DashboardHeader, EmptyMessage, SectionCard, StatCard,
} from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatNumber } from "../../utils/format";
import { useDashboardData } from "../../utils/useDashboardData";

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useDashboardData();
  if (loading) return <LoadingSpinner label="Loading platform overview" />;

  const stats = data?.stats || {};
  const ai = data?.ai_usage || {};
  return (
    <>
      <DashboardHeader
        eyebrow="Platform control"
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description="Monitor users, learning activity, courses, and AI consumption across LearnAI."
      />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Administrators" value={stats.admins} icon={ShieldCheck} />
        <StatCard label="Teachers" value={stats.teachers} icon={GraduationCap} color="violet" />
        <StatCard label="Students" value={stats.students} icon={Users} color="emerald" />
        <StatCard label="Total courses" value={stats.courses} icon={BookOpen} color="amber" />
        <StatCard label="AI requests (30d)" value={ai.requests} icon={Bot} color="rose" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <SectionCard
          id="activity"
          title="System activity"
          description="Latest auditable platform events"
          action={<Activity className="text-brand-600" size={20} />}
        >
          {data?.activity_logs?.length ? (
            <div className="divide-y divide-slate-100">
              {data.activity_logs.map((item) => (
                <div key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{item.description || item.action}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.user_name || "System"} · {formatDate(item.created_at, { hour: "numeric", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : <EmptyMessage>No activity has been recorded yet.</EmptyMessage>}
        </SectionCard>

        <div className="space-y-6">
          <SectionCard title="AI usage" description="Gemini consumption during the last 30 days">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-brand-50 p-4">
                <p className="text-xs font-medium text-brand-700">Tokens used</p>
                <p className="mt-2 text-2xl font-bold text-ink">{formatNumber(ai.total_tokens)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Active AI users</p>
                <p className="mt-2 text-2xl font-bold text-ink">{formatNumber(ai.active_ai_users)}</p>
              </div>
            </div>
          </SectionCard>
          <SectionCard
            title="Recent courses"
            action={<Link to="/courses" className="text-sm font-semibold text-brand-600">View all</Link>}
          >
            {data?.courses?.length ? (
              <div className="space-y-3">
                {data.courses.slice(0, 4).map((course) => (
                  <Link key={course.id} to={`/courses/${course.id}`} className="block rounded-xl border border-slate-100 p-3 hover:border-brand-200">
                    <p className="font-medium text-ink">{course.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {course.teacher_name} · {course.student_count} students
                    </p>
                  </Link>
                ))}
              </div>
            ) : <EmptyMessage>No courses have been created.</EmptyMessage>}
          </SectionCard>
        </div>
      </div>
    </>
  );
}
