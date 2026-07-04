import { useState } from "react";
import { Sparkles } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, errorMessage } from "../../services/api";
import { useTeacherCourses } from "../../utils/useTeacherCourses";

export default function AIQuestionGenerator() {
  const { courses, error: courseError } = useTeacherCourses();
  const [form, setForm] = useState({ course_id: "", topic: "", difficulty: "intermediate", question_count: 5 });
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const generate = async (event) => {
    event.preventDefault(); setLoading(true); setError(""); setQuiz(null);
    try {
      const { data } = await aiApi.generateQuiz({ ...form, course_id: Number(form.course_id), question_count: Number(form.question_count) });
      setQuiz(data.quiz);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };
  return <>
    <PageHeader eyebrow="Gemini AI" title="AI Question Generator" description="Generate course-grounded multiple-choice questions and answer explanations." />
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <Card className="h-fit p-5"><form onSubmit={generate} className="space-y-4">
        {(error || courseError) && <Alert>{error || courseError}</Alert>}
        <label><span className="label">Course</span><select required className="field" value={form.course_id} onChange={(event) => setForm({ ...form, course_id: event.target.value })}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <Input label="Topic" required minLength="3" value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} />
        <label><span className="label">Difficulty</span><select className="field" value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
        <Input label="Question count" type="number" min="1" max="20" value={form.question_count} onChange={(event) => setForm({ ...form, question_count: event.target.value })} />
        <Button type="submit" loading={loading} className="w-full"><Sparkles size={18} /> Generate questions</Button>
      </form></Card>
      <Card className="min-h-96 p-6">{!quiz ? <div className="grid min-h-80 place-items-center text-center text-slate-500"><div><Sparkles className="mx-auto text-brand-500" size={34} /><p className="mt-3">Generated questions will appear here.</p></div></div> :
        <div><h2 className="text-xl font-bold">{quiz.title}</h2><p className="mt-2 text-sm text-slate-500">{quiz.description}</p><div className="mt-6 space-y-5">{quiz.questions.map((question, index) => <div key={`${question.question}-${index}`} className="rounded-xl border border-slate-100 p-4"><p className="font-medium">{index + 1}. {question.question}</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => <p key={`${option}-${optionIndex}`} className={`rounded-lg p-2 text-sm ${optionIndex === question.correct_index ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-600"}`}>{option}</p>)}</div><p className="mt-3 text-xs text-slate-500">{question.explanation}</p></div>)}</div></div>}
      </Card>
    </div>
  </>;
}
