import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileUp } from "lucide-react";
import { useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import FileUpload from "../../components/FileUpload";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { assignmentsApi, assetUrl, errorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";

export default function SubmitAssignment() {
  const params = useParams();
  const assignmentId = params.id || params.assignmentId;
  const [assignment, setAssignment] = useState(null);
  const [existing, setExisting] = useState(null);
  const [file, setFile] = useState(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(() => assignmentsApi.get(assignmentId).then(({ data }) => { setAssignment(data.assignment); setExisting(data.submission); }).catch((requestError) => setError(errorMessage(requestError))).finally(() => setLoading(false)), [assignmentId]);
  useEffect(() => { load(); }, [load]);
  const submit = async (event) => {
    event.preventDefault();
    if (!file) { setError("Choose a file to submit"); return; }
    setSubmitting(true); setError("");
    const formData = new FormData();
    formData.append("assignment", file);
    if (content.trim()) formData.append("content", content.trim());
    try {
      await assignmentsApi.submit(assignmentId, formData);
      setSuccess(existing ? "Assignment resubmitted successfully" : "Assignment submitted successfully");
      setFile(null); setContent(""); await load();
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setSubmitting(false); }
  };
  if (loading) return <LoadingSpinner label="Loading assignment" />;
  if (!assignment) return <Alert>{error}</Alert>;
  return <>
    <PageHeader eyebrow={assignment.course_title} title={assignment.title} description={`Due ${formatDate(assignment.due_at)} · ${assignment.max_score} points`} />
    <div className="mb-5 space-y-3">{error && <Alert>{error}</Alert>}{success && <Alert type="success">{success}</Alert>}</div>
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <Card className="p-6"><h2 className="font-bold">Assignment brief</h2><div className="mt-4 whitespace-pre-wrap leading-7 text-slate-600">{assignment.description}</div>{assignment.instructions && <><h3 className="mt-6 font-bold">Instructions</h3><div className="mt-3 whitespace-pre-wrap leading-7 text-slate-600">{assignment.instructions}</div></>}</Card>
      <div className="space-y-5">
        {existing && <Card className="border-emerald-200 bg-emerald-50/50 p-5"><div className="flex items-center gap-2 font-bold text-emerald-700"><CheckCircle2 size={19} /> Submitted</div><p className="mt-2 text-sm text-emerald-800">Status: {existing.status}</p>{existing.score !== null && <p className="mt-2 text-sm font-semibold text-emerald-800">Score: {existing.score} / {assignment.max_score}</p>}{existing.feedback && <p className="mt-3 text-sm text-emerald-800">{existing.feedback}</p>}{existing.file_path && <a href={assetUrl(`/uploads/${existing.file_path}`)} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-semibold text-brand-600">Open submitted file</a>}</Card>}
        <Card className="p-5"><h2 className="font-bold">{existing ? "Resubmit assignment" : "Submit assignment"}</h2><form onSubmit={submit} className="mt-4 space-y-4"><label><span className="label">Submission notes (optional)</span><textarea rows="4" className="field" value={content} onChange={(event) => setContent(event.target.value)} /></label><FileUpload required label="Assignment file" accept=".pdf,.docx,.pptx,.txt,.zip,image/*,video/mp4" file={file} helpText="PDF, Office, text, ZIP, image, or MP4" onChange={setFile} /><Button type="submit" loading={submitting} className="w-full"><FileUp size={18} /> {existing ? "Resubmit" : "Submit work"}</Button></form></Card>
      </div>
    </div>
  </>;
}
