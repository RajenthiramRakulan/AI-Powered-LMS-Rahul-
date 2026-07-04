import { useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, errorMessage } from "../../services/api";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function NotesSummarizer() {
  const { courses } = useStudentCourses();
  const [notes, setNotes] = useState("");
  const [format, setFormat] = useState("concise");
  const [courseId, setCourseId] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const summarize = async (event) => {
    event.preventDefault(); setLoading(true); setError(""); setSummary("");
    try {
      const { data } = await aiApi.summarize({ notes, format, ...(courseId ? { course_id: Number(courseId) } : {}) });
      setSummary(data.summary);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };
  return <>
    <PageHeader eyebrow="Gemini AI" title="Notes Summarizer" description="Turn detailed notes into clear, structured revision material." />
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="p-5"><form onSubmit={summarize} className="space-y-4">{error && <Alert>{error}</Alert>}<label><span className="label">Your notes</span><textarea required minLength="50" rows="16" className="field" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Paste at least 50 characters of notes…" /></label><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">Summary style</span><select className="field" value={format} onChange={(event) => setFormat(event.target.value)}><option value="concise">Concise</option><option value="detailed">Detailed</option><option value="revision">Revision notes</option></select></label><label><span className="label">Course context (optional)</span><select className="field" value={courseId} onChange={(event) => setCourseId(event.target.value)}><option value="">No course context</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label></div><Button type="submit" loading={loading} className="w-full"><Sparkles size={18} /> Summarize notes</Button></form></Card>
      <Card className="min-h-96 p-6">{summary ? <div><div className="mb-4 flex items-center gap-2 font-bold text-brand-700"><FileText size={20} /> Generated summary</div><div className="whitespace-pre-wrap leading-7 text-slate-700">{summary}</div></div> : <div className="grid min-h-96 place-items-center text-center text-slate-500"><div><FileText className="mx-auto text-brand-500" size={34} /><p className="mt-3">Your summary will appear here.</p></div></div>}</Card>
    </div>
  </>;
}
