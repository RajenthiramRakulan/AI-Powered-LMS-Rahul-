import {
  BookOpen, BrainCircuit, CheckCircle2, ClipboardList, Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  DashboardHeader, EmptyMessage, ProgressBar, QuickAction, SectionCard, StatCard,
} from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";
import { useDashboardData } from "../../utils/useDashboardData";

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useDashboardData();
  if (loading) return <LoadingSpinner label="Loading learning dashboard" />;
  const stats = data?.stats || {};

  return (
    <>
      <DashboardHeader
        eyebrow="My learning"
        title={`Keep going, ${user.name.split(" ")[0]}`}
        description="Continue your courses, stay ahead of assignments, and review your quiz progress."
      />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Enrolled courses" value={stats.enrolled_courses} icon={BookOpen} />
        <StatCard label="Pending assignments" value={stats.pending_assignments} icon={ClipboardList} color="amber" />
        <StatCard label="Quiz attempts" value={stats.quiz_attempts} icon={Trophy} color="violet" />
        <StatCard
          label="Average progress"
          value={`${Math.round(Number(stats.average_progress || 0))}%`}
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <SectionCard
          title="Continue learning"
          description="Progress across your enrolled courses"
          action={<Link to="/student/courses" className="text-sm font-semibold text-brand-600">Browse courses</Link>}
        >
          {data?.courses?.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.courses.map((course) => (
                <Link key={course.id} to={`/student/courses/${course.id}`} className="rounded-xl border border-slate-100 p-4 hover:border-brand-200">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{course.category}</p>
                  <h3 className="mt-1 font-bold text-ink">{course.title}</h3>
                  <div className="mt-4">
                    <ProgressBar value={course.progress_percentage} />
                  </div>
                </Link>
              ))}
            </div>
          ) : <EmptyMessage>You have not enrolled in a course yet.</EmptyMessage>}
        </SectionCard>

        <div className="space-y-6">
          <QuickAction
            to="/student/ai-tutor"
            icon={BrainCircuit}
            title="Ask your AI Tutor"
            description="Get a clear explanation grounded in your course."
          />
          <SectionCard id="assignments" title="Pending assignments">
            {data?.pending_assignments?.length ? (
              <div className="space-y-3">
                {data.pending_assignments.map((assignment) => (
                  <div key={assignment.id} className="rounded-xl border border-slate-100 p-3">
                    <p className="font-medium text-ink">{assignment.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{assignment.course_title}</p>
                    <p className="mt-2 text-xs font-medium text-amber-700">
                      Due {formatDate(assignment.due_at)}
                    </p>
                  </div>
                ))}
              </div>
            ) : <EmptyMessage>You are caught up. Nice work!</EmptyMessage>}
          </SectionCard>
        </div>
      </div>

      <SectionCard className="mt-6" title="Recent quiz attempts" description="Your latest assessment results">
        {data?.attempts?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.attempts.map((attempt) => (
              <div key={attempt.id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">{attempt.quiz_title}</p>
                    <p className="mt-1 text-xs text-slate-500">{attempt.course_title}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                    attempt.passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                  }`}>
                    {Math.round(Number(attempt.percentage))}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : <EmptyMessage>No quiz attempts yet.</EmptyMessage>}
      </SectionCard>
    </>
  );
}
