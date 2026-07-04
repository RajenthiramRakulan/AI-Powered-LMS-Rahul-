import { Coins, Users, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { SectionCard, StatCard } from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, errorMessage } from "../../services/api";
import { formatDate, formatNumber } from "../../utils/format";

export default function AIUsageReports() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    aiApi.reports({ days }).then(({ data }) => setReport(data)).catch((requestError) => setError(errorMessage(requestError)));
  }, [days]);
  if (!report && !error) return <LoadingSpinner label="Loading AI usage" />;
  const totalRequests = report?.by_feature.reduce((sum, item) => sum + Number(item.requests), 0) || 0;
  const tokens = report?.by_feature.reduce((sum, item) => sum + Number(item.prompt_tokens) + Number(item.completion_tokens), 0) || 0;
  const activeUsers = report?.by_role.reduce((sum, item) => sum + Number(item.active_users), 0) || 0;
  return (
    <>
      <PageHeader eyebrow="Super Admin" title="AI Usage Reports" description="Review Gemini requests, token consumption, features, and user adoption."
        action={<select className="field w-auto" value={days} onChange={(event) => { setReport(null); setError(""); setDays(Number(event.target.value)); }}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></select>} />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}
      {report && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="AI requests" value={totalRequests} icon={Zap} />
          <StatCard label="Tokens consumed" value={tokens} icon={Coins} color="violet" />
          <StatCard label="Active AI users" value={activeUsers} icon={Users} color="emerald" />
        </div>
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <SectionCard title="Usage by feature">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase text-slate-400"><tr><th className="pb-3">Feature</th><th className="pb-3">Requests</th><th className="pb-3 text-right">Tokens</th></tr></thead><tbody className="divide-y divide-slate-100">{report.by_feature.map((item) => <tr key={item.feature}><td className="py-3 capitalize">{item.feature.replaceAll("_", " ")}</td><td className="py-3">{formatNumber(item.requests)}</td><td className="py-3 text-right">{formatNumber(Number(item.prompt_tokens) + Number(item.completion_tokens))}</td></tr>)}</tbody></table></div>
          </SectionCard>
          <SectionCard title="Usage by role">
            <div className="space-y-3">{report.by_role.map((item) => <div key={item.role} className="flex justify-between rounded-xl bg-slate-50 p-3"><span className="capitalize">{item.role.replace("_", " ")}</span><span className="text-right"><strong>{formatNumber(item.requests)}</strong><small className="ml-2 text-slate-400">{item.active_users} users</small></span></div>)}</div>
          </SectionCard>
        </div>
        <SectionCard className="mt-6" title="Recent AI activity" description="Latest user-level AI request metadata">
          <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase text-slate-400"><tr><th className="pb-3">User</th><th className="pb-3">Feature</th><th className="pb-3">Role</th><th className="pb-3">Model</th><th className="pb-3 text-right">Date</th></tr></thead><tbody className="divide-y divide-slate-100">{report.recent_usage?.map((item) => <tr key={item.id}><td className="py-3"><strong className="block">{item.name}</strong><span className="text-xs text-slate-400">{item.email}</span></td><td className="py-3 capitalize">{item.feature.replaceAll("_", " ")}</td><td className="py-3 capitalize">{item.role.replace("_", " ")}</td><td className="py-3">{item.model_name}</td><td className="py-3 text-right">{formatDate(item.created_at)}</td></tr>)}</tbody></table></div>
        </SectionCard>
      </>}
    </>
  );
}
