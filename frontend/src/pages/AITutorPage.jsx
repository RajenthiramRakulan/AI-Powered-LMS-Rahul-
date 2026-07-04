import { useEffect, useState } from "react";
import { BarChart3, Bot, Send, Sparkles } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import { Alert, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { aiApi, coursesApi, errorMessage } from "../services/api";
import { formatNumber } from "../utils/format";

function StudentTutor() {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    coursesApi.list()
      .then(({ data }) => setCourses(data.courses))
      .catch((requestError) => setError(errorMessage(requestError)));
  }, []);

  const ask = async (event) => {
    event.preventDefault();
    if (!question.trim()) return;
    const prompt = question;
    setMessages((items) => [...items, { role: "user", text: prompt }]);
    setQuestion("");
    setBusy(true);
    setError("");
    try {
      const { data } = await aiApi.chat({
        message: prompt,
        ...(courseId ? { course_id: Number(courseId) } : {}),
      });
      setMessages((items) => [...items, { role: "assistant", text: data.answer }]);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mx-auto max-w-4xl overflow-hidden">
      <div className="border-b border-slate-100 p-4">
        <label className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center">
          <span className="font-medium">Course context</span>
          <select className="field max-w-xs" value={courseId} onChange={(event) => setCourseId(event.target.value)}>
            <option value="">General tutor</option>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </label>
      </div>
      <div className="min-h-[420px] space-y-5 bg-slate-50/50 p-5 sm:p-8">
        {!messages.length && (
          <div className="flex h-72 flex-col items-center justify-center text-center">
            <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand-100 text-brand-700"><Sparkles /></span>
            <h2 className="font-bold">What would you like to understand?</h2>
            <p className="mt-2 max-w-md text-sm text-slate-500">Choose a course for grounded answers, or ask a general learning question.</p>
          </div>
        )}
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}>
            {message.role === "assistant" && <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 text-white"><Bot size={18} /></span>}
            <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "bg-brand-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
              {message.text}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-slate-400">Gemini is thinking…</p>}
        {error && <Alert>{error}</Alert>}
      </div>
      <form onSubmit={ask} className="flex gap-3 border-t border-slate-200 p-4">
        <textarea rows="2" className="field resize-none" placeholder="Ask a learning question…" value={question} onChange={(event) => setQuestion(event.target.value)} />
        <Button type="submit" disabled={!question.trim()} loading={busy} className="self-end">
          <Send size={18} /> <span className="hidden sm:inline">Ask</span>
        </Button>
      </form>
    </Card>
  );
}

function TeacherQuizGenerator() {
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({ course_id: "", topic: "", difficulty: "intermediate", question_count: 5 });
  const [quiz, setQuiz] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    coursesApi.list().then(({ data }) => setCourses(data.courses)).catch((requestError) => setError(errorMessage(requestError)));
  }, []);

  const generate = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setQuiz(null);
    try {
      const { data } = await aiApi.generateQuiz({
        ...form,
        course_id: Number(form.course_id),
        question_count: Number(form.question_count),
      });
      setQuiz(data.quiz);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <Card className="h-fit p-5">
        <form onSubmit={generate} className="space-y-4">
          <label><span className="label">Course</span><select required className="field" value={form.course_id} onChange={(event) => setForm({ ...form, course_id: event.target.value })}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
          <label><span className="label">Quiz topic</span><input required minLength="3" className="field" value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} /></label>
          <label><span className="label">Difficulty</span><select className="field" value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
          <label><span className="label">Questions</span><input type="number" min="1" max="20" className="field" value={form.question_count} onChange={(event) => setForm({ ...form, question_count: event.target.value })} /></label>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" loading={busy} className="w-full"><Sparkles size={18} /> Generate questions</Button>
        </form>
      </Card>
      <Card className="min-h-96 p-6">
        {!quiz ? (
          <div className="grid min-h-80 place-items-center text-center text-slate-500">
            <div><Sparkles className="mx-auto text-brand-500" size={32} /><p className="mt-3">Your generated quiz will appear here.</p></div>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-bold text-ink">{quiz.title}</h2>
            <p className="mt-2 text-sm text-slate-500">{quiz.description}</p>
            <div className="mt-6 space-y-5">
              {quiz.questions.map((item, index) => (
                <div key={`${item.question}-${index}`} className="rounded-xl border border-slate-100 p-4">
                  <p className="font-medium text-ink">{index + 1}. {item.question}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {item.options.map((option, optionIndex) => (
                      <p key={option} className={`rounded-lg px-3 py-2 text-sm ${optionIndex === item.correct_index ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-600"}`}>{option}</p>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{item.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function AiReports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    aiApi.reports().then(({ data }) => setReport(data)).catch((requestError) => setError(errorMessage(requestError)));
  }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!report) return <p className="text-slate-500">Loading AI reports…</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {report.by_feature.map((item) => (
        <Card key={item.feature} className="p-5">
          <BarChart3 className="text-brand-600" />
          <p className="mt-4 text-sm capitalize text-slate-500">{item.feature.replaceAll("_", " ")}</p>
          <p className="mt-1 text-3xl font-bold text-ink">{formatNumber(item.requests)}</p>
          <p className="mt-2 text-xs text-slate-400">{formatNumber(Number(item.prompt_tokens) + Number(item.completion_tokens))} tokens</p>
        </Card>
      ))}
    </div>
  );
}

export default function AITutorPage() {
  const { user } = useAuth();
  const teacher = user.role === "teacher";
  const administrator = ["super_admin", "admin"].includes(user.role);
  return (
    <>
      <PageHeader
        eyebrow="Powered by Gemini"
        title={teacher ? "AI Quiz Generator" : administrator ? "AI Usage Reports" : "AI Tutor"}
        description={teacher
          ? "Generate course-grounded multiple-choice questions for your assessments."
          : administrator
            ? "Monitor how AI tools are used across the learning platform."
            : "Ask for explanations, examples, and study guidance grounded in course material."}
      />
      {teacher ? <TeacherQuizGenerator /> : administrator ? <AiReports /> : <StudentTutor />}
    </>
  );
}
