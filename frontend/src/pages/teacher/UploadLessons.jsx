import { useCallback, useEffect, useState } from "react";
import { FileUp, Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import FileUpload from "../../components/FileUpload";
import Input from "../../components/Input";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, lessonsApi } from "../../services/api";
import { useTeacherCourses } from "../../utils/useTeacherCourses";

export default function UploadLessons() {
  const [searchParams] = useSearchParams();
  const { courses } = useTeacherCourses();
  const [courseId, setCourseId] = useState(searchParams.get("course") || "");
  const [lessons, setLessons] = useState([]);
  const [lesson, setLesson] = useState({ title: "", content: "", video_url: "", duration_minutes: 0, is_preview: false });
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(Boolean(searchParams.get("course")));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    try { const { data } = await lessonsApi.listByCourse(courseId); setLessons(data.lessons); } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  }, [courseId]);
  useEffect(() => {
    if (!courseId) return undefined;
    let active = true;
    lessonsApi.listByCourse(courseId)
      .then(({ data }) => { if (active) setLessons(data.lessons); })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [courseId]);
  const createLesson = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await lessonsApi.create({ ...lesson, course_id: Number(courseId), video_url: lesson.video_url || null, duration_minutes: Number(lesson.duration_minutes), status: "published" });
      setLesson({ title: "", content: "", video_url: "", duration_minutes: 0, is_preview: false }); setSuccess("Lesson created"); load();
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setSaving(false); }
  };
  const uploadMaterial = async (lessonId) => {
    const file = files[lessonId];
    if (!file) return;
    const formData = new FormData();
    formData.append("material", file);
    formData.append("title", file.name);
    try {
      await lessonsApi.uploadMaterial(lessonId, formData);
      setSuccess("Material uploaded successfully"); setFiles({ ...files, [lessonId]: null });
    } catch (requestError) { setError(errorMessage(requestError)); }
  };
  if (loading) return <LoadingSpinner label="Loading lessons" />;
  return <>
    <PageHeader eyebrow="Teacher" title="Lessons & Materials" description="Create course lessons and attach PDFs, Office documents, images, or MP4 videos." />
    <div className="mb-5 space-y-3">{error && <Alert>{error}</Alert>}{success && <Alert type="success">{success}</Alert>}</div>
    <label className="mb-6 block max-w-lg"><span className="label">Course</span><select className="field" value={courseId} onChange={(event) => { setLessons([]); setLoading(Boolean(event.target.value)); setCourseId(event.target.value); }}><option value="">Choose one of your courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
    {courseId ? <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <Card className="h-fit p-5"><h2 className="mb-4 font-bold">Add lesson</h2><form onSubmit={createLesson} className="space-y-4">
        <Input label="Lesson title" required minLength="3" value={lesson.title} onChange={(event) => setLesson({ ...lesson, title: event.target.value })} />
        <label><span className="label">Content</span><textarea required minLength="20" rows="7" className="field" value={lesson.content} onChange={(event) => setLesson({ ...lesson, content: event.target.value })} /></label>
        <Input label="Video URL (optional)" type="url" value={lesson.video_url} onChange={(event) => setLesson({ ...lesson, video_url: event.target.value })} />
        <Input label="Duration in minutes" type="number" min="0" value={lesson.duration_minutes} onChange={(event) => setLesson({ ...lesson, duration_minutes: event.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lesson.is_preview} onChange={(event) => setLesson({ ...lesson, is_preview: event.target.checked })} /> Allow as preview</label>
        <Button type="submit" loading={saving} className="w-full"><Plus size={18} /> Add lesson</Button>
      </form></Card>
      <div className="space-y-4">{lessons.map((item) => <Card key={item.id} className="p-5 hover:border-brand-200 hover:shadow-md"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold text-brand-600">Lesson {item.position}</p><h3 className="mt-1 font-bold">{item.title}</h3><p className="mt-1 text-xs text-slate-500">{item.duration_minutes} minutes</p></div><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold capitalize text-brand-700">{item.status}</span></div><div className="mt-4 border-t border-slate-100 pt-4"><FileUpload label="Lesson material" accept=".pdf,.docx,.pptx,image/*,video/mp4" file={files[item.id]} helpText="PDF, DOCX, PPTX, image, or MP4" onChange={(selected) => setFiles({ ...files, [item.id]: selected })} /><Button className="mt-3 w-full sm:w-auto" variant="secondary" disabled={!files[item.id]} onClick={() => uploadMaterial(item.id)}><FileUp size={17} /> Upload material</Button></div></Card>)}</div>
    </div> : <Card className="p-10 text-center text-slate-500">Choose a course to manage its lessons and materials.</Card>}
  </>;
}
