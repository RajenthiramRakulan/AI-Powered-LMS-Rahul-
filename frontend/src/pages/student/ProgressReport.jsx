import { BookOpen, CheckCircle2, TrendingUp, Trophy } from "lucide-react";
import { ProgressBar, SectionCard, StatCard } from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { formatDate } from "../../utils/format";
import { useDashboardData } from "../../utils/useDashboardData";

export default function ProgressReport() {
  const { data, error, loading } = useDashboardData();
  if (loading) return <LoadingSpinner label="Building progress report" />;
  if (!data) return <Alert>{error}</Alert>;
  const stats = data.stats;
  return <>
    <PageHeader eyebrow="Student" title="Progress Report" description="A clear view of course completion, assignment workload, and quiz performance." />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Enrolled courses" value={stats.enrolled_courses} icon={BookOpen} />
      <StatCard label="Completed courses" value={stats.completed_courses} icon={CheckCircle2} color="emerald" />
      <StatCard label="Average progress" value={`${Math.round(Number(stats.average_progress || 0))}%`} icon={TrendingUp} color="violet" />
      <StatCard label="Quiz attempts" value={stats.quiz_attempts} icon={Trophy} color="amber" />
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <SectionCard title="Course progress">
        {data.courses.length ? <div className="space-y-4">{data.courses.map((course) => <div key={course.id} className="rounded-xl border border-slate-100 p-4"><div className="mb-3 flex justify-between gap-3"><div><p className="font-medium">{course.title}</p><p className="text-xs text-slate-400">{course.completed_lessons} of {course.total_lessons} lessons</p></div><span className="text-xs capitalize text-slate-500">{course.enrollment_status}</span></div><ProgressBar value={course.progress_percentage} /></div>)}</div> : <EmptyState icon={BookOpen} title="No progress yet" text="Enroll in a course to begin tracking progress." />}
      </SectionCard>
      <SectionCard title="Quiz performance">
        {data.attempts.length ? <div className="space-y-3">{data.attempts.map((attempt) => <div key={attempt.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><p className="font-medium">{attempt.quiz_title}</p><p className="text-xs text-slate-400">{attempt.course_title} · {formatDate(attempt.submitted_at)}</p></div><span className={`font-bold ${attempt.passed ? "text-emerald-600" : "text-red-500"}`}>{Math.round(Number(attempt.percentage))}%</span></div>)}</div> : <EmptyMessage />}
      </SectionCard>
    </div>
  </>;
}

function EmptyMessage() {
  return <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Complete a quiz to see performance data.</div>;
}
