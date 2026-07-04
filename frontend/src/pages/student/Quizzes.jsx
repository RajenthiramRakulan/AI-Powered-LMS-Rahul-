import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { errorMessage, quizzesApi } from "../../services/api";
import { formatDate } from "../../utils/format";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function Quizzes() {
  const [searchParams] = useSearchParams();
  const { courses, loading: courseLoading, error: courseError } = useStudentCourses();
  const [courseId, setCourseId] = useState(searchParams.get("course") || "");
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(Boolean(searchParams.get("course")));
  const [error, setError] = useState("");
  useEffect(() => {
    quizzesApi.myAttempts().then(({ data }) => setAttempts(data.attempts)).catch((requestError) => setError(errorMessage(requestError)));
  }, []);
  useEffect(() => {
    if (!courseId) return;
    quizzesApi.listByCourse(courseId).then(({ data }) => setQuizzes(data.quizzes)).catch((requestError) => setError(errorMessage(requestError))).finally(() => setLoading(false));
  }, [courseId]);
  if (courseLoading) return <LoadingSpinner label="Loading quizzes" />;
  return <>
    <PageHeader eyebrow="Student" title="Quizzes" description="Attend course quizzes and review your latest scores." />
    {(error || courseError) && <div className="mb-5"><Alert>{error || courseError}</Alert></div>}
    <label className="mb-6 block max-w-lg"><span className="label">Course</span><select className="field" value={courseId} onChange={(event) => { setQuizzes([]); setLoading(Boolean(event.target.value)); setCourseId(event.target.value); }}><option value="">Choose an enrolled course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
    {loading ? <LoadingSpinner label="Loading quizzes" /> : courseId && quizzes.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{quizzes.map((quiz) => <Card key={quiz.id} className="p-5"><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-700">{quiz.question_count} questions</span><h2 className="mt-4 text-lg font-bold">{quiz.title}</h2><p className="mt-2 text-sm text-slate-500">{quiz.description || "Test your understanding of this course."}</p><p className="mt-4 text-xs text-slate-400">Pass mark: {quiz.pass_percentage}%</p><Link to={`/student/quizzes/${quiz.id}/attempt`} className="btn-primary mt-5 w-full">Start quiz</Link></Card>)}</div> : <EmptyState icon={Trophy} title={courseId ? "No quizzes" : "Choose a course"} text={courseId ? "There are no published quizzes for this course." : "Select an enrolled course to view quizzes."} />}
    <div className="mt-8"><h2 className="mb-4 text-lg font-bold">Recent attempts</h2>{attempts.length ? <div className="card overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400"><tr><th className="px-5 py-3">Quiz</th><th className="px-5 py-3">Course</th><th className="px-5 py-3">Attempt</th><th className="px-5 py-3">Score</th><th className="px-5 py-3">Date</th></tr></thead><tbody className="divide-y divide-slate-100">{attempts.slice(0, 10).map((attempt) => <tr key={attempt.id}><td className="px-5 py-4 font-medium">{attempt.quiz_title}</td><td className="px-5 py-4 text-slate-500">{attempt.course_title}</td><td className="px-5 py-4">#{attempt.attempt_number}</td><td className="px-5 py-4"><span className={attempt.passed ? "text-emerald-700" : "text-red-600"}>{Math.round(Number(attempt.percentage))}%</span></td><td className="px-5 py-4 text-slate-500">{formatDate(attempt.submitted_at)}</td></tr>)}</tbody></table></div> : <EmptyState icon={Trophy} title="No attempts yet" text="Your quiz results will appear here." />}</div>
  </>;
}
