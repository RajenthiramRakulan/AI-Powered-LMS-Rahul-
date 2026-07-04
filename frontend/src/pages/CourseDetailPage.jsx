import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, LoaderCircle, PlayCircle, Plus } from "lucide-react";
import { useParams } from "react-router-dom";
import { coursesApi, errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Alert, Loading, Modal, PageHeader } from "../components/ui";

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [active, setActive] = useState(null);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [lesson, setLesson] = useState({ title: "", content: "", video_url: "", duration_minutes: 0, is_preview: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => coursesApi.get(id).then(({ data }) => { setData(data); setActive((old) => old || data.lessons[0]); }).catch((e) => setError(errorMessage(e))), [id]);
  useEffect(() => { load(); }, [load]);
  if (!data && !error) return <Loading label="Opening course" />;
  if (!data) return <Alert>{error}</Alert>;
  const { course, lessons } = data;
  const editor = ["super_admin", "admin"].includes(user.role) || course.teacher_id === user.id;
  const enroll = async () => { setBusy(true); try { await coursesApi.enroll(id); await load(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const complete = async () => { setBusy(true); try { await coursesApi.completeLesson(id, active.id); await load(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const addLesson = async (e) => { e.preventDefault(); setBusy(true); try { await coursesApi.addLegacyLesson(id, { ...lesson, video_url: lesson.video_url || null, duration_minutes: Number(lesson.duration_minutes) }); setLessonOpen(false); setLesson({ title: "", content: "", video_url: "", duration_minutes: 0, is_preview: false }); await load(); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); } };
  return <>
    <PageHeader eyebrow={`${course.category} · ${course.level}`} title={course.title} description={`${course.teacher_name} · ${lessons.length} lessons`}
      action={editor ? <button className="btn-primary" onClick={() => setLessonOpen(true)}><Plus size={18} /> Add lesson</button>
        : user.role === "student" && !course.is_enrolled ? <button disabled={busy} onClick={enroll} className="btn-primary">Enroll now</button> : null} />
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}
    <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
      <aside className="card h-fit overflow-hidden"><div className="border-b border-slate-100 p-4 font-bold">Course content</div>
        {lessons.length ? lessons.map((item) => <button key={item.id} onClick={() => setActive(item)} className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left last:border-0 ${active?.id === item.id ? "bg-brand-50" : "hover:bg-slate-50"}`}>
          {item.is_completed ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} /> : <PlayCircle className="mt-0.5 shrink-0 text-slate-400" size={18} />}
          <span><strong className="block text-sm">{item.title}</strong><small className="mt-1 flex items-center gap-1 text-slate-400"><Clock size={12} /> {item.duration_minutes} min</small></span>
        </button>) : <p className="p-5 text-sm text-slate-500">No lessons yet.</p>}
      </aside>
      <article className="card min-h-96 p-6 sm:p-8">{active ? <>
        <span className="text-sm font-semibold text-brand-600">Lesson {active.position}</span><h2 className="mt-2 text-2xl font-bold">{active.title}</h2>
        {active.video_url && <a className="mt-5 inline-flex items-center gap-2 text-brand-600" href={active.video_url} target="_blank" rel="noreferrer"><PlayCircle /> Open lesson video</a>}
        <div className="mt-6 whitespace-pre-wrap leading-8 text-slate-600">{active.content}</div>
        {user.role === "student" && course.is_enrolled && !active.is_completed && <button onClick={complete} disabled={busy} className="btn-primary mt-8">{busy && <LoaderCircle className="animate-spin" size={18} />} Mark complete</button>}
      </> : <p className="text-slate-500">Select a lesson to begin.</p>}</article>
    </div>
    <Modal open={lessonOpen} title="Add lesson" onClose={() => setLessonOpen(false)}><form onSubmit={addLesson} className="space-y-4">
      <label><span className="label">Title</span><input required minLength="3" className="field" value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} /></label>
      <label><span className="label">Lesson content</span><textarea required minLength="20" rows="8" className="field" value={lesson.content} onChange={(e) => setLesson({ ...lesson, content: e.target.value })} /></label>
      <div className="grid gap-4 sm:grid-cols-2"><label><span className="label">Video URL (optional)</span><input type="url" className="field" value={lesson.video_url} onChange={(e) => setLesson({ ...lesson, video_url: e.target.value })} /></label><label><span className="label">Duration (minutes)</span><input type="number" min="0" className="field" value={lesson.duration_minutes} onChange={(e) => setLesson({ ...lesson, duration_minutes: e.target.value })} /></label></div>
      <button disabled={busy} className="btn-primary">Save lesson</button>
    </form></Modal>
  </>;
}
