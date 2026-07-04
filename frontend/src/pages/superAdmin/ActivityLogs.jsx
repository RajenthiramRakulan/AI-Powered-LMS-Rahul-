import { Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Button from "../../components/Button";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, systemApi } from "../../services/api";
import { formatDate } from "../../utils/format";

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await systemApi.activityLogs({ page, limit: 25, ...(search ? { search } : {}) });
      setLogs(data.logs);
      setPagination(data.pagination);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, search]);
  useEffect(() => { const timer = setTimeout(load, 250); return () => clearTimeout(timer); }, [load]);

  return <>
    <PageHeader eyebrow="Super Admin" title="Activity Logs" description="Audit platform actions, actors, affected records, and request context." />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="card overflow-hidden">
      <div className="relative border-b border-slate-100 p-4"><Search className="absolute left-7 top-7 text-slate-400" size={18} /><input className="field pl-10" placeholder="Search actions, descriptions, or users…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div>
      {loading ? <LoadingSpinner label="Loading activity logs" /> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400"><tr><th className="px-5 py-3">Action</th><th className="px-5 py-3">Actor</th><th className="px-5 py-3">Entity</th><th className="px-5 py-3">IP address</th><th className="px-5 py-3 text-right">Time</th></tr></thead><tbody className="divide-y divide-slate-100">{logs.map((log) => <tr key={log.id}><td className="px-5 py-4"><strong className="block text-ink">{log.action}</strong><span className="text-xs text-slate-500">{log.description}</span></td><td className="px-5 py-4">{log.user_name || "System"}<span className="block text-xs text-slate-400">{log.user_email}</span></td><td className="px-5 py-4 text-slate-500">{log.entity_type || "—"} {log.entity_id ? `#${log.entity_id}` : ""}</td><td className="px-5 py-4 text-slate-500">{log.ip_address || "—"}</td><td className="px-5 py-4 text-right text-slate-500">{formatDate(log.created_at, { hour: "numeric", minute: "2-digit" })}</td></tr>)}</tbody></table>{!logs.length && <div className="p-10 text-center text-slate-500">No activity logs found.</div>}</div>}
      <div className="flex items-center justify-between border-t border-slate-100 p-4 text-sm"><span className="text-slate-500">{pagination.total} records</span><div className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>
    </div>
  </>;
}
