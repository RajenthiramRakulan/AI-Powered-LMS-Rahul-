import { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../Button";
import Input from "../Input";
import LoadingSpinner from "../LoadingSpinner";
import Modal from "../Modal";
import { Alert, PageHeader } from "../ui";
import { coursesApi, errorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";

export default function CourseManagementView({
  eyebrow = "Super Admin",
  title = "Manage Courses",
  description = "Review, edit, publish, archive, or remove any course on the platform.",
}) {
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await coursesApi.list({
        page,
        limit: 20,
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
      });
      setCourses(data.courses);
      setPagination(data.pagination || { total: data.courses.length, pages: 1 });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timer = setTimeout(loadCourses, 250);
    return () => clearTimeout(timer);
  }, [loadCourses, refresh]);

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

  const updateCourse = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await coursesApi.update(editing.id, form);
      setSuccess("Course updated successfully");
      setEditing(null);
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteCourse = async (course) => {
    if (!window.confirm(`Delete "${course.title}" and its related learning records?`)) return;
    setError("");
    try {
      await coursesApi.remove(course.id);
      setSuccess("Course deleted successfully");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        action={<Link to="/courses/new" className="btn-primary"><Plus size={18} /> Create course</Link>}
      />
      <div className="mb-5 space-y-3">
        {error && <Alert>{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}
      </div>
      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input className="field pl-10" placeholder="Search courses…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </div>
          <select className="field" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        {loading ? <LoadingSpinner label="Loading courses" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Course</th><th className="px-5 py-3">Teacher</th><th className="px-5 py-3">Students</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Created</th><th className="px-5 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4"><Link to={`/courses/${course.id}`} className="font-semibold text-ink hover:text-brand-600">{course.title}</Link><p className="mt-1 text-xs text-slate-500">{course.category} · {course.level}</p></td>
                    <td className="px-5 py-4 text-slate-600">{course.teacher_name}</td>
                    <td className="px-5 py-4 text-slate-600">{course.student_count}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${course.status === "published" ? "bg-emerald-50 text-emerald-700" : course.status === "archived" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>{course.status}</span></td>
                    <td className="px-5 py-4 text-slate-500">{formatDate(course.created_at)}</td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1"><button title="Edit" onClick={() => openEdit(course)} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><Edit3 size={17} /></button><button title="Delete" onClick={() => deleteCourse(course)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!courses.length && <div className="p-10 text-center text-sm text-slate-500">No courses match these filters.</div>}
          </div>
        )}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
          <span className="text-slate-500">{pagination.total || 0} courses</span>
          <div className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div>
        </div>
      </div>

      <Modal open={Boolean(editing)} title="Edit course" onClose={() => setEditing(null)}>
        <form onSubmit={updateCourse} className="space-y-4">
          <Input label="Title" required minLength="3" value={form.title || ""} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <label><span className="label">Description</span><textarea required minLength="20" rows="5" className="field" value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <Input label="Category" required value={form.category || ""} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">Level</span><select className="field" value={form.level || "beginner"} onChange={(event) => setForm({ ...form, level: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
            <label><span className="label">Status</span><select className="field" value={form.status || "draft"} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
          </div>
          <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" loading={saving}>Save course</Button></div>
        </form>
      </Modal>
    </>
  );
}
