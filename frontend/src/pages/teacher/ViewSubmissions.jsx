import { useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import Input from "../../components/Input";
import LoadingSpinner from "../../components/LoadingSpinner";
import Modal from "../../components/Modal";
import { Alert, PageHeader } from "../../components/ui";
import { assignmentsApi, assetUrl, errorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";

export default function ViewSubmissions() {
  const [searchParams] = useSearchParams();
  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("assignment") || "");
  const [submissions, setSubmissions] = useState([]);
  const [grading, setGrading] = useState(null);
  const [grade, setGrade] = useState({ score: "", feedback: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    assignmentsApi.list({ limit: 100 })
      .then(({ data }) => {
        setAssignments(data.assignments);
        if (!selectedId && data.assignments[0]) setSelectedId(String(data.assignments[0].id));
      })
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [selectedId]);

  const loadSubmissions = useCallback(async () => {
    if (!selectedId) { setSubmissions([]); return; }
    setLoading(true);
    try {
      const { data } = await assignmentsApi.submissions(selectedId);
      setSubmissions(data.submissions);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  }, [selectedId]);
  useEffect(() => {
    if (!selectedId) return undefined;
    let active = true;
    assignmentsApi.submissions(selectedId)
      .then(({ data }) => { if (active) setSubmissions(data.submissions); })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedId]);

  const openGrade = (submission) => {
    setGrading(submission);
    setGrade({ score: submission.score ?? "", feedback: submission.feedback || "" });
  };
  const saveGrade = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await assignmentsApi.gradeSubmission(grading.id, { score: Number(grade.score), feedback: grade.feedback || null });
      setGrading(null); setSuccess("Submission graded successfully"); loadSubmissions();
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setSaving(false); }
  };

  return <>
    <PageHeader eyebrow="Teacher" title="Student Submissions" description="Review submitted work, provide marks, and leave actionable feedback." />
    <div className="mb-5 space-y-3">{error && <Alert>{error}</Alert>}{success && <Alert type="success">{success}</Alert>}</div>
    <div className="card overflow-hidden">
      <div className="border-b border-slate-100 p-4"><label className="flex flex-col gap-2 sm:flex-row sm:items-center"><span className="text-sm font-medium">Assignment</span><select className="field max-w-lg" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Choose an assignment</option>{assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title} — {assignment.course_title}</option>)}</select></label></div>
      {loading ? <LoadingSpinner label="Loading submissions" /> : <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Submitted</th><th className="px-5 py-3">Score</th><th className="px-5 py-3">File</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{submissions.map((submission) => <tr key={submission.id}><td className="px-5 py-4"><strong className="block">{submission.student_name}</strong><span className="text-xs text-slate-400">{submission.student_email}</span></td><td className="px-5 py-4 capitalize">{submission.status}</td><td className="px-5 py-4 text-slate-500">{formatDate(submission.submitted_at)}</td><td className="px-5 py-4">{submission.score ?? "Not graded"}</td><td className="px-5 py-4">{submission.file_url && <a href={assetUrl(submission.file_url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600">Open <ExternalLink size={14} /></a>}</td><td className="px-5 py-4 text-right"><Button size="sm" variant="secondary" onClick={() => openGrade(submission)}>Grade</Button></td></tr>)}</tbody></table>{!submissions.length && <div className="p-10 text-center text-slate-500">No submissions for this assignment.</div>}</div>}
    </div>
    <Modal open={Boolean(grading)} title={`Grade ${grading?.student_name || "submission"}`} onClose={() => setGrading(null)}>
      <form onSubmit={saveGrade} className="space-y-4"><Input label="Score" type="number" min="0" required value={grade.score} onChange={(event) => setGrade({ ...grade, score: event.target.value })} /><label><span className="label">Feedback</span><textarea rows="6" className="field" value={grade.feedback} onChange={(event) => setGrade({ ...grade, feedback: event.target.value })} /></label><div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setGrading(null)}>Cancel</Button><Button type="submit" loading={saving}>Save grade</Button></div></form>
    </Modal>
  </>;
}
