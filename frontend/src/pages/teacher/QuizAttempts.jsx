import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, quizzesApi } from "../../services/api";
import { formatDate } from "../../utils/format";

export default function QuizAttempts() {
  const [searchParams] = useSearchParams();
  const [quizzes, setQuizzes] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("quiz") || "");
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    quizzesApi.list({ limit: 100 })
      .then(({ data }) => {
        setQuizzes(data.quizzes);
        if (!selectedId && data.quizzes[0]) setSelectedId(String(data.quizzes[0].id));
      })
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [selectedId]);
  const loadAttempts = useCallback(async () => {
    if (!selectedId) { setAttempts([]); return; }
    setLoading(true);
    try { const { data } = await quizzesApi.attempts(selectedId); setAttempts(data.attempts); }
    catch (requestError) { setError(errorMessage(requestError)); }
    finally { setLoading(false); }
  }, [selectedId]);
  useEffect(() => {
    if (!selectedId) return undefined;
    let active = true;
    quizzesApi.attempts(selectedId)
      .then(({ data }) => { if (active) setAttempts(data.attempts); })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedId]);

  return <>
    <PageHeader eyebrow="Teacher" title="Quiz Attempts" description="Review student scores, pass results, and attempt history." />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center"><span className="text-sm font-medium">Quiz</span><select className="field max-w-lg" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Choose a quiz</option>{quizzes.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title} — {quiz.course_title}</option>)}</select><Button size="sm" variant="secondary" disabled={!selectedId} onClick={loadAttempts}>Refresh</Button></div>
      {loading ? <LoadingSpinner label="Loading attempts" /> : <div className="overflow-x-auto"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Attempt</th><th className="px-5 py-3">Score</th><th className="px-5 py-3">Percentage</th><th className="px-5 py-3">Result</th><th className="px-5 py-3">Submitted</th></tr></thead><tbody className="divide-y divide-slate-100">{attempts.map((attempt) => <tr key={attempt.id}><td className="px-5 py-4"><strong className="block">{attempt.student_name}</strong><span className="text-xs text-slate-400">{attempt.student_email}</span></td><td className="px-5 py-4">#{attempt.attempt_number}</td><td className="px-5 py-4">{attempt.score}</td><td className="px-5 py-4">{Math.round(Number(attempt.percentage))}%</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${attempt.passed ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{attempt.passed ? "Passed" : "Not passed"}</span></td><td className="px-5 py-4 text-slate-500">{formatDate(attempt.submitted_at)}</td></tr>)}</tbody></table>{!attempts.length && <div className="p-10 text-center text-slate-500">No attempts for this quiz yet.</div>}</div>}
    </div>
  </>;
}
