import { BookOpen, BrainCircuit, GraduationCap, UserCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { SectionCard, StatCard } from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, dashboardApi, errorMessage } from "../../services/api";
import { formatNumber } from "../../utils/format";

export default function Reports() {
  const [dashboard, setDashboard] = useState(null);
  const [aiReport, setAiReport] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([dashboardApi.get(), aiApi.reports()])
      .then(([dashboardResponse, aiResponse]) => {
        setDashboard(dashboardResponse.data);
        setAiReport(aiResponse.data);
      })
      .catch((requestError) => setError(errorMessage(requestError)));
  }, []);
  if (!dashboard && !error) return <LoadingSpinner label="Loading administration reports" />;
  if (!dashboard) return <Alert>{error}</Alert>;
  const stats = dashboard.stats;
  return <>
    <PageHeader eyebrow="Administration" title="Reports" description="Review platform users, course activity, and aggregate AI adoption." />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Teachers" value={stats.teachers} icon={GraduationCap} />
      <StatCard label="Students" value={stats.students} icon={Users} color="emerald" />
      <StatCard label="Courses" value={stats.courses} icon={BookOpen} color="violet" />
      <StatCard label="Active users" value={stats.active_users} icon={UserCheck} color="amber" />
    </div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <SectionCard title="AI usage by feature" description={`Aggregate activity over ${aiReport?.period_days || 30} days`}>
        <div className="space-y-3">{aiReport?.by_feature?.map((item) => <div key={item.feature} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><span className="flex items-center gap-2 capitalize"><BrainCircuit className="text-brand-600" size={17} />{item.feature.replaceAll("_", " ")}</span><strong>{formatNumber(item.requests)}</strong></div>)}</div>
      </SectionCard>
      <SectionCard title="Recent course activity">
        <div className="space-y-3">{dashboard.courses?.map((course) => <div key={course.id} className="flex justify-between rounded-xl border border-slate-100 p-3"><span><strong className="block text-sm">{course.title}</strong><small className="text-slate-500">{course.teacher_name}</small></span><span className="text-xs text-slate-400">{course.student_count} students</span></div>)}</div>
      </SectionCard>
    </div>
  </>;
}
