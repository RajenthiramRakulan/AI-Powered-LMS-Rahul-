import { useEffect, useState } from "react";
import { MessageSquareText, Sparkles } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, assignmentsApi, errorMessage } from "../../services/api";

export default function AIAssignmentFeedback() {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [submissionId, setSubmissionId] = useState("");
  const [rubric, setRubric] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    assignmentsApi.list({ limit: 100 }).then(({ data }) => setAssignments(data.assignments)).catch((requestError) => setError(errorMessage(requestError)));
  }, []);
  useEffect(() => {
    if (!assignmentId) return;
    assignmentsApi.submissions(assignmentId).then(({ data }) => setSubmissions(data.submissions)).catch((requestError) => setError(errorMessage(requestError)));
  }, [assignmentId]);
  const generate = async (event) => {
    event.preventDefault(); setLoading(true); setError(""); setFeedback("");
    try {
      const { data } = await aiApi.assignmentFeedback({ submission_id: Number(submissionId), ...(rubric.trim() ? { rubric: rubric.trim() } : {}) });
      setFeedback(data.feedback);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };
  return <>
    <PageHeader eyebrow="Gemini AI" title="AI Assignment Feedback" description="Generate formative feedback for a student submission. Review it before sharing." />
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <Card className="h-fit p-5"><form onSubmit={generate} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <label><span className="label">Assignment</span><select required className="field" value={assignmentId} onChange={(event) => { setSubmissionId(""); setSubmissions([]); setAssignmentId(event.target.value); }}><option value="">Choose an assignment</option>{assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title}</option>)}</select></label>
        <label><span className="label">Student submission</span><select required disabled={!assignmentId} className="field" value={submissionId} onChange={(event) => setSubmissionId(event.target.value)}><option value="">Choose a submission</option>{submissions.map((submission) => <option key={submission.id} value={submission.id}>{submission.student_name} — {submission.status}</option>)}</select></label>
        <label><span className="label">Additional rubric (optional)</span><textarea rows="6" className="field" value={rubric} onChange={(event) => setRubric(event.target.value)} placeholder="Explain the criteria Gemini should emphasize…" /></label>
        <Button type="submit" loading={loading} disabled={!submissionId} className="w-full"><Sparkles size={18} /> Generate feedback</Button>
      </form></Card>
      <Card className="min-h-96 p-6">{feedback ? <div><div className="mb-4 flex items-center gap-2 font-bold text-brand-700"><MessageSquareText size={20} /> Suggested feedback</div><div className="whitespace-pre-wrap leading-7 text-slate-700">{feedback}</div><p className="mt-6 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">AI feedback is formative. Review accuracy and tone before using it for grading.</p></div> : <div className="grid min-h-80 place-items-center text-center text-slate-500"><div><MessageSquareText className="mx-auto text-brand-500" size={34} /><p className="mt-3">Select a submission to generate feedback.</p></div></div>}</Card>
    </div>
  </>;
}
