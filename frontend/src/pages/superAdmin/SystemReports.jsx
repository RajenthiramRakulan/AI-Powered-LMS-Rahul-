import { BookOpen, BrainCircuit, ClipboardCheck, GraduationCap, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyMessage, SectionCard, StatCard } from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, systemApi } from "../../services/api";
import { formatNumber } from "../../utils/format";

export default function SystemReports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    systemApi.reports().then(({ data }) => setReport(data)).catch((requestError) => setError(errorMessage(requestError)));
  }, []);
  if (!report && !error) return <LoadingSpinner label="Building system report" />;
  if (!report) return <Alert>{error}</Alert>;
  const roleTotal = (role) => report.users_by_role.find((item) => item.role === role)?.total || 0;

  return (
    <>
      <PageHeader eyebrow="Super Admin" title="System Reports" description="A consolidated view of users, learning, assessments, and AI adoption." />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="All users" value={report.users_by_role.reduce((sum, item) => sum + Number(item.total), 0)} icon={Users} />
        <StatCard label="Teachers" value={roleTotal("teacher")} icon={GraduationCap} color="violet" />
        <StatCard label="Enrollments" value={report.learning.enrollments} icon={BookOpen} color="emerald" />
        <StatCard label="AI requests" value={report.ai.requests} icon={BrainCircuit} color="rose" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SectionCard title="Users by role">
          <div className="space-y-3">
            {report.users_by_role.map((item) => (
              <div key={item.role} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="capitalize text-slate-600">{item.role.replace("_", " ")}</span>
                <strong className="text-ink">{formatNumber(item.total)}</strong>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Users by account status">
          <div className="space-y-3">
            {report.users_by_status.map((item) => (
              <div key={item.status} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="capitalize text-slate-600">{item.status}</span>
                <strong className="text-ink">{formatNumber(item.total)}</strong>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Assessment activity">
          <div className="grid grid-cols-2 gap-3">
            {[["Assignments", report.assessments.assignments, ClipboardCheck], ["Submissions", report.assessments.submissions, Trophy], ["Quizzes", report.assessments.quizzes, Trophy], ["Quiz attempts", report.assessments.quiz_attempts, ClipboardCheck]].map(([label, value, Icon]) => (
              <div key={label} className="rounded-xl bg-brand-50 p-4"><Icon className="text-brand-600" size={19} /><p className="mt-3 text-xs text-brand-700">{label}</p><p className="mt-1 text-xl font-bold text-ink">{formatNumber(value)}</p></div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Courses by status">
          {report.courses_by_status.length ? (
            <div className="space-y-3">
              {report.courses_by_status.map((item) => <div key={item.status} className="flex justify-between rounded-xl bg-slate-50 px-4 py-3"><span className="capitalize text-slate-600">{item.status}</span><strong>{formatNumber(item.total)}</strong></div>)}
            </div>
          ) : <EmptyMessage>No courses to report.</EmptyMessage>}
        </SectionCard>
      </div>
    </>
  );
}
