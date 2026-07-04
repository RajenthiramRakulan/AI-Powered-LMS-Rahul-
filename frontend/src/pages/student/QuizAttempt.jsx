import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, quizzesApi } from "../../services/api";

export default function QuizAttempt() {
  const params = useParams();
  const quizId = params.id || params.quizId;
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([quizzesApi.get(quizId), quizzesApi.questions(quizId)])
      .then(([quizResponse, questionsResponse]) => { setQuiz(quizResponse.data.quiz); setQuestions(questionsResponse.data.questions); })
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [quizId]);
  const submit = async (event) => {
    event.preventDefault();
    if (Object.keys(answers).length !== questions.length) { setError("Answer every question before submitting"); return; }
    setSubmitting(true); setError("");
    try {
      const orderedAnswers = questions.map((question) => Number(answers[question.id]));
      const { data } = await quizzesApi.attempt(quizId, orderedAnswers);
      setResult(data);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setSubmitting(false); }
  };
  if (loading) return <LoadingSpinner label="Preparing quiz" />;
  if (!quiz) return <Alert>{error}</Alert>;
  if (result) return <>
    <PageHeader eyebrow="Quiz result" title={result.passed ? "You passed!" : "Keep practicing"} description={`Score: ${result.score} / ${result.total_points} · ${Math.round(result.percentage)}%`} />
    <Card className={`mb-6 p-6 ${result.passed ? "border-emerald-200 bg-emerald-50/40" : "border-amber-200 bg-amber-50/40"}`}><div className="flex items-center gap-3">{result.passed ? <CheckCircle2 className="text-emerald-600" size={28} /> : <XCircle className="text-amber-600" size={28} />}<div><h2 className="font-bold">{result.passed ? "Pass achieved" : "Pass mark not reached"}</h2><p className="text-sm text-slate-600">Attempt #{result.attempt_number}</p></div></div></Card>
    <div className="space-y-4">{questions.map((question, index) => { const feedback = result.feedback[index]; return <Card key={question.id} className="p-5"><div className="flex gap-3">{feedback.correct ? <CheckCircle2 className="shrink-0 text-emerald-500" /> : <XCircle className="shrink-0 text-red-500" />}<div><p className="font-medium">{index + 1}. {question.question}</p><p className="mt-2 text-sm text-slate-600">Your answer: {question.options[feedback.selected_index]}</p>{!feedback.correct && <p className="mt-1 text-sm font-medium text-emerald-700">Correct answer: {question.options[feedback.correct_index]}</p>}<p className="mt-2 text-xs text-slate-500">{feedback.explanation}</p></div></div></Card>; })}</div>
    <Link to="/student/quizzes" className="btn-primary mt-6">Back to quizzes</Link>
  </>;
  return <>
    <PageHeader eyebrow={quiz.course_title} title={quiz.title} description={`${quiz.question_count} questions · Pass mark ${quiz.pass_percentage}%`} />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <form onSubmit={submit} className="space-y-5">{questions.map((question, index) => <Card key={question.id} className="p-6"><p className="font-bold">{index + 1}. {question.question}</p><div className="mt-4 space-y-2">{question.options.map((option, optionIndex) => <label key={`${option}-${optionIndex}`} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${Number(answers[question.id]) === optionIndex ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-100 hover:bg-slate-50"}`}><input type="radio" name={`question-${question.id}`} value={optionIndex} checked={Number(answers[question.id]) === optionIndex} onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })} />{option}</label>)}</div></Card>)}<div className="flex justify-end"><Button type="submit" loading={submitting}>Submit answers</Button></div></form>
  </>;
}
