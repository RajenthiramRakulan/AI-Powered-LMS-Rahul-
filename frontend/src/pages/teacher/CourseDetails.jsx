import { useEffect, useState } from "react";
import { ClipboardList, Clock, Plus, Upload } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { coursesApi, errorMessage } from "../../services/api";

export default function CourseDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { coursesApi.get(id).then(({ data: response }) => setData(response)).catch((requestError) => setError(errorMessage(requestError))); }, [id]);
  if (!data && !error) return <LoadingSpinner label="Loading course details" />;
  if (!data) return <Alert>{error}</Alert>;
  return <>
    <PageHeader eyebrow={`${data.course.category} · ${data.course.level}`} title={data.course.title} description={data.course.description}
      action={<Link to={`/teacher/lessons?course=${id}`} className="btn-primary"><Upload size={18} /> Manage lessons</Link>} />
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      <Card className="p-5"><p className="text-sm text-slate-500">Status</p><p className="mt-2 font-bold capitalize">{data.course.status}</p></Card>
      <Card className="p-5"><p className="text-sm text-slate-500">Lessons</p><p className="mt-2 text-2xl font-bold">{data.lessons.length}</p></Card>
      <Card className="p-5"><p className="text-sm text-slate-500">Instructor</p><p className="mt-2 font-bold">{data.course.teacher_name}</p></Card>
    </div>
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <Card className="overflow-hidden"><div className="border-b border-slate-100 p-5"><h2 className="font-bold">Course lessons</h2></div>
        {data.lessons.length ? <div className="divide-y divide-slate-100">{data.lessons.map((lesson) => <div key={lesson.id} className="flex items-center justify-between gap-4 p-5"><div><p className="font-medium">{lesson.position}. {lesson.title}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Clock size={13} /> {lesson.duration_minutes} minutes</p></div><span className="text-xs capitalize text-slate-400">{lesson.status}</span></div>)}</div> : <EmptyState icon={Plus} title="No lessons yet" text="Add the first lesson to this course." />}</Card>
      <div className="space-y-3">
        <Link to={`/teacher/assignments/create?course=${id}`} className="btn-secondary w-full justify-start"><ClipboardList size={18} /> Create assignment</Link>
        <Link to={`/teacher/quizzes/create?course=${id}`} className="btn-secondary w-full justify-start"><Plus size={18} /> Create quiz</Link>
      </div>
    </div>
  </>;
}
