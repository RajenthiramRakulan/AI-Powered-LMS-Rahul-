import {
  BookOpen, ClipboardCheck, FileText, Sparkles, Users, Workflow,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  DashboardHeader, EmptyMessage, QuickAction, SectionCard, StatCard,
} from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";
import { useDashboardData } from "../../utils/useDashboardData";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useDashboardData();
  if (loading) return <LoadingSpinner label="Loading teaching dashboard" />;
  const stats = data?.stats || {};

  return (
    <>
      <DashboardHeader
        eyebrow="Teaching workspace"
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Track your classes, assessments, and recent student work."
      />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="My courses" value={stats.courses} icon={BookOpen} />
        <StatCard label="Students" value={stats.students} icon={Users} color="emerald" />
        <StatCard label="Assignments" value={stats.assignments} icon={FileText} color="violet" />
        <StatCard label="Submissions" value={stats.submissions} icon={ClipboardCheck} color="amber" />
        <StatCard label="Quizzes" value={stats.quizzes} icon={Workflow} color="rose" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.35fr]">
        <div className="space-y-6">
          <QuickAction
            to="/teacher/ai-question-generator"
            icon={Sparkles}
            title="Generate quiz questions with AI"
            description="Create course-grounded MCQs in seconds."
          />
          <SectionCard
            title="My courses"
            action={<Link to="/teacher/courses" className="text-sm font-semibold text-brand-600">View all</Link>}
          >
            {data?.courses?.length ? (
              <div className="space-y-3">
                {data.courses.map((course) => (
                  <Link key={course.id} to={`/teacher/courses/${course.id}`} className="block rounded-xl border border-slate-100 p-3 hover:border-brand-200">
                    <div className="flex justify-between gap-3">
                      <strong className="text-sm text-ink">{course.title}</strong>
                      <span className="text-xs capitalize text-slate-400">{course.status}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {course.student_count} students · {course.lesson_count} lessons
                    </p>
                  </Link>
                ))}
              </div>
            ) : <EmptyMessage>Create your first course to begin teaching.</EmptyMessage>}
          </SectionCard>
        </div>

        <SectionCard
          id="assessment"
          title="Recent submissions"
          description="Latest work submitted by your students"
        >
          {data?.submissions?.length ? (
            <div className="divide-y divide-slate-100">
              {data.submissions.map((submission) => (
                <div key={submission.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{submission.assignment_title}</p>
                    <p className="mt-1 text-sm text-slate-500">{submission.student_name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs capitalize text-amber-700">
                      {submission.status}
                    </span>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(submission.submitted_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : <EmptyMessage>No student submissions yet.</EmptyMessage>}
        </SectionCard>
      </div>
    </>
  );
}
