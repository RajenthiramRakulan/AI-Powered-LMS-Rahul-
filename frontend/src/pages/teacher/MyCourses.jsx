import { useState } from "react";
import { BookOpen, Edit3, Plus, Trash2, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import LoadingSpinner from "../../components/LoadingSpinner";
import Modal from "../../components/Modal";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { coursesApi, errorMessage } from "../../services/api";
import { useTeacherCourses } from "../../utils/useTeacherCourses";

export default function MyCourses() {
  const { courses, loading, error: loadError, reload } = useTeacherCourses();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const openEdit = (course) => {
    setEditing(course);
    setForm({
      title: course.title,
      description: course.description,
      category: course.category,
      level: course.level,
      status: course.status,
    });
  };
  const update = async (event) => {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      await coursesApi.update(editing.id, form);
      setEditing(null); setSuccess("Course updated successfully"); reload();
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setSaving(false); }
  };
  const remove = async (course) => {
    if (!window.confirm(`Delete "${course.title}"?`)) return;
    try {
      await coursesApi.remove(course.id);
      setSuccess("Course deleted successfully"); reload();
    } catch (requestError) { setError(errorMessage(requestError)); }
  };
  if (loading) return <LoadingSpinner label="Loading your courses" />;
  return <>
    <PageHeader eyebrow="Teacher" title="My Courses" description="Create and manage your learning experiences."
      action={<Link to="/teacher/courses/create" className="btn-primary"><Plus size={18} /> New course</Link>} />
    <div className="mb-5 space-y-3">{(error || loadError) && <Alert>{error || loadError}</Alert>}{success && <Alert type="success">{success}</Alert>}</div>
    {!courses.length ? <EmptyState icon={BookOpen} title="No courses yet" text="Create your first course to start teaching." action={<Link to="/teacher/courses/create" className="btn-primary">Create course</Link>} /> :
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{courses.map((course) => (
        <Card key={course.id} className="overflow-hidden">
          <div className="h-24 bg-gradient-to-br from-brand-600 to-blue-800 p-4 text-white"><span className="rounded-full bg-white/15 px-2.5 py-1 text-xs capitalize">{course.status}</span></div>
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{course.category}</p>
            <h2 className="mt-1 text-lg font-bold text-ink">{course.title}</h2>
            <p className="mt-3 text-sm text-slate-500">{course.student_count} students · {course.lesson_count} lessons</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to={`/teacher/courses/${course.id}`} className="btn-secondary text-sm">Details</Link>
              <Link to={`/teacher/lessons?course=${course.id}`} className="btn-secondary text-sm"><Upload size={16} /> Lessons</Link>
              <button onClick={() => openEdit(course)} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><Edit3 size={17} /></button>
              <button onClick={() => remove(course)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>
            </div>
          </div>
        </Card>
      ))}</div>}
    <Modal open={Boolean(editing)} title="Edit course" onClose={() => setEditing(null)}>
      <form onSubmit={update} className="space-y-4">
        <Input label="Title" required value={form.title || ""} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <label><span className="label">Description</span><textarea required minLength="20" rows="5" className="field" value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <Input label="Category" required value={form.category || ""} onChange={(event) => setForm({ ...form, category: event.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2"><label><span className="label">Level</span><select className="field" value={form.level || "beginner"} onChange={(event) => setForm({ ...form, level: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label><span className="label">Status</span><select className="field" value={form.status || "draft"} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label></div>
        <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" loading={saving}>Save changes</Button></div>
      </form>
    </Modal>
  </>;
}
