import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { Alert, PageHeader } from "../../components/ui";
import { coursesApi, errorMessage } from "../../services/api";

export default function CreateCourse() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", category: "", level: "beginner", status: "draft", thumbnail_url: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const { data } = await coursesApi.create({ ...form, thumbnail_url: form.thumbnail_url || null });
      navigate(`/teacher/courses/${data.id}`, { replace: true });
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };
  return <>
    <PageHeader eyebrow="Teacher" title="Create Course" description="Set up the course foundation, then add lessons and materials." />
    <Card className="mx-auto max-w-3xl p-6">
      <form onSubmit={submit} className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <Input label="Course title" required minLength="3" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <label><span className="label">Description</span><textarea required minLength="20" rows="7" className="field" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Category" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          <label><span className="label">Level</span><select className="field" value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
          <label><span className="label">Status</span><select className="field" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        </div>
        <Input label="Thumbnail URL (optional)" type="url" value={form.thumbnail_url} onChange={(event) => setForm({ ...form, thumbnail_url: event.target.value })} />
        <div className="flex justify-end"><Button type="submit" loading={loading}>Create course</Button></div>
      </form>
    </Card>
  </>;
}
