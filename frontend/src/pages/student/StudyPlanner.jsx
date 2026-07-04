import { useState } from "react";
import { CalendarCheck, Sparkles } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, errorMessage } from "../../services/api";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function StudyPlanner() {
  const { courses } = useStudentCourses();
  const [form, setForm] = useState({ goal: "", current_level: "beginner", weeks: 4, hours_per_week: 5, course_id: "" });
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const generate = async (event) => {
    event.preventDefault(); setLoading(true); setError(""); setPlan(null);
    try {
      const { data } = await aiApi.studyPlanner({ ...form, weeks: Number(form.weeks), hours_per_week: Number(form.hours_per_week), ...(form.course_id ? { course_id: Number(form.course_id) } : { course_id: undefined }) });
      setPlan(data.plan);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };
  return <>
    <PageHeader eyebrow="Gemini AI" title="Study Planner" description="Build a realistic weekly plan around your goal and available time." />
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <Card className="h-fit p-5"><form onSubmit={generate} className="space-y-4">{error && <Alert>{error}</Alert>}<label><span className="label">Learning goal</span><textarea required minLength="5" rows="4" className="field" value={form.goal} onChange={(event) => setForm({ ...form, goal: event.target.value })} /></label><label><span className="label">Current level</span><select className="field" value={form.current_level} onChange={(event) => setForm({ ...form, current_level: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><div className="grid grid-cols-2 gap-3"><Input label="Weeks" type="number" min="1" max="24" value={form.weeks} onChange={(event) => setForm({ ...form, weeks: event.target.value })} /><Input label="Hours/week" type="number" min="1" max="80" value={form.hours_per_week} onChange={(event) => setForm({ ...form, hours_per_week: event.target.value })} /></div><label><span className="label">Course (optional)</span><select className="field" value={form.course_id} onChange={(event) => setForm({ ...form, course_id: event.target.value })}><option value="">General plan</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><Button type="submit" loading={loading} className="w-full"><Sparkles size={18} /> Build study plan</Button></form></Card>
      <div>{plan ? <><Card className="mb-5 p-6"><div className="flex items-center gap-2 text-brand-700"><CalendarCheck /><h2 className="text-xl font-bold">{plan.goal}</h2></div><p className="mt-3 text-slate-600">{plan.overview}</p></Card><div className="space-y-4">{plan.weeks.map((week) => <Card key={week.week} className="p-5"><p className="text-sm font-semibold text-brand-600">Week {week.week}</p><h3 className="mt-1 font-bold">{week.focus}</h3><div className="mt-4 grid gap-4 md:grid-cols-2"><div><p className="text-xs font-semibold uppercase text-slate-400">Objectives</p><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">{week.objectives.map((item) => <li key={item}>{item}</li>)}</ul></div><div><p className="text-xs font-semibold uppercase text-slate-400">Activities</p><ul className="mt-2 space-y-1 text-sm text-slate-600">{week.activities.map((item) => <li key={item.activity}>{item.activity} <span className="text-slate-400">({item.duration_minutes} min)</span></li>)}</ul></div></div><p className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-800"><strong>Checkpoint:</strong> {week.checkpoint}</p></Card>)}</div></> : <Card className="grid min-h-96 place-items-center text-center text-slate-500"><div><CalendarCheck className="mx-auto text-brand-500" size={36} /><p className="mt-3">Your weekly study plan will appear here.</p></div></Card>}</div>
    </div>
  </>;
}
