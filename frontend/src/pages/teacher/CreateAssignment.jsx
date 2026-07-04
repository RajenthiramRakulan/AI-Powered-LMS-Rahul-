import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { Alert, PageHeader } from "../../components/ui";
import { assignmentsApi, errorMessage, lessonsApi } from "../../services/api";
import { useTeacherCourses } from "../../utils/useTeacherCourses";

export default function CreateAssignment() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { courses, error: courseError } = useTeacherCourses();
  const [lessons, setLessons] = useState([]);
  const [form, setForm] = useState({
    course_id: searchParams.get("course") || "",
    lesson_id: "",
    title: "",
    description: "",
    instructions: "",
    max_score: 100,
    due_at: "",
    status: "published",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!form.course_id) return;
    lessonsApi.listByCourse(form.course_id)
      .then(({ data }) => setLessons(data.lessons))
      .catch((requestError) => {
        setLessons([]);
        setError(errorMessage(requestError));
      });
  }, [form.course_id]);

  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const { data } = await assignmentsApi.create({
        ...form,
        course_id: Number(form.course_id),
        lesson_id: form.lesson_id ? Number(form.lesson_id) : null,
        max_score: Number(form.max_score),
        due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
      });
      navigate(`/teacher/submissions?assignment=${data.assignment.id}`, { replace: true });
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };

  return <>
    <PageHeader eyebrow="Teacher" title="Create Assignment" description="Publish clear instructions, deadlines, and marking expectations." />
    <Card className="mx-auto max-w-3xl p-6">
      <form onSubmit={submit} className="space-y-5">
        {(error || courseError) && <Alert>{error || courseError}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">Course</span><select required className="field" value={form.course_id} onChange={(event) => { setLessons([]); setForm({ ...form, course_id: event.target.value, lesson_id: "" }); }}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
          <label><span className="label">Lesson (optional)</span><select className="field" value={form.lesson_id} onChange={(event) => setForm({ ...form, lesson_id: event.target.value })}><option value="">Course-level assignment</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></label>
        </div>
        <Input label="Assignment title" required minLength="3" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <label><span className="label">Description</span><textarea required minLength="10" rows="5" className="field" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label><span className="label">Instructions</span><textarea rows="5" className="field" value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} /></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Maximum score" type="number" min="1" required value={form.max_score} onChange={(event) => setForm({ ...form, max_score: event.target.value })} />
          <Input label="Due date" type="datetime-local" value={form.due_at} onChange={(event) => setForm({ ...form, due_at: event.target.value })} />
          <label><span className="label">Status</span><select className="field" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        </div>
        <div className="flex justify-end"><Button type="submit" loading={loading}>Create assignment</Button></div>
      </form>
    </Card>
  </>;
}
