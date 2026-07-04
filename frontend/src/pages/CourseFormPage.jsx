import { useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { aiApi, coursesApi, errorMessage } from "../services/api";
import { Alert, PageHeader } from "../components/ui";

export default function CourseFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", category: "", level: "beginner", status: "draft" });
  const [idea, setIdea] = useState({ topic: "", audience: "", lesson_count: 6 });
  const [outline, setOutline] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const create = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const { data } = await coursesApi.create(form);
      if (outline) for (const lesson of outline.lessons) await coursesApi.addLegacyLesson(data.id, {
        title: lesson.title,
        content: `Learning objective: ${lesson.objective}`,
        duration_minutes: lesson.duration_minutes,
      });
      navigate(`/courses/${data.id}`);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  const generate = async () => {
    setBusy(true); setError("");
    try {
      const { data } = await aiApi.courseOutline({ ...idea, lesson_count: Number(idea.lesson_count) });
      setOutline(data.outline); setForm({ ...form, title: data.outline.title, description: data.outline.description });
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  return <>
    <PageHeader eyebrow="Course builder" title="Create a course" description="Build manually or let Gemini draft a structured starting point." />
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <form onSubmit={create} className="card space-y-5 p-6">
        <label><span className="label">Course title</span><input required minLength="3" className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label><span className="label">Description</span><textarea required minLength="20" rows="6" className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label><span className="label">Category</span><input required className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></label>
          <label><span className="label">Level</span><select className="field" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}><option>beginner</option><option>intermediate</option><option>advanced</option></select></label>
          <label><span className="label">Status</span><select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>draft</option><option>published</option></select></label>
        </div>
        {outline && <div className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900"><strong>{outline.lessons.length} AI-drafted lessons will be added:</strong><ol className="mt-2 list-inside list-decimal space-y-1">{outline.lessons.map((l) => <li key={l.title}>{l.title}</li>)}</ol></div>}
        <button disabled={busy} className="btn-primary">{busy && <LoaderCircle className="animate-spin" size={18} />} Create course</button>
      </form>
      <aside className="card h-fit p-6"><div className="mb-4 flex items-center gap-2 font-bold text-brand-700"><Sparkles size={19} /> Gemini course starter</div>
        <div className="space-y-4"><label><span className="label">Topic</span><input className="field" value={idea.topic} onChange={(e) => setIdea({ ...idea, topic: e.target.value })} /></label><label><span className="label">Audience</span><input className="field" placeholder="e.g. New developers" value={idea.audience} onChange={(e) => setIdea({ ...idea, audience: e.target.value })} /></label><label><span className="label">Number of lessons</span><input type="number" min="2" max="20" className="field" value={idea.lesson_count} onChange={(e) => setIdea({ ...idea, lesson_count: e.target.value })} /></label>
          <button type="button" disabled={busy || !idea.topic || !idea.audience} onClick={generate} className="btn-secondary w-full"><Sparkles size={17} /> Draft outline</button></div>
      </aside>
    </div>
  </>;
}
