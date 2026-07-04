import { useCallback, useEffect, useState } from "react";
import { BookOpen, ClipboardList, Trophy } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { coursesApi, errorMessage } from "../../services/api";

export default function CourseDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const load = useCallback(() => coursesApi.get(id).then(({ data: response }) => setData(response)).catch((requestError) => setError(errorMessage(requestError))), [id]);
  useEffect(() => { load(); }, [load]);
  const enroll = async () => {
    setEnrolling(true);
    try { await coursesApi.enroll(id); await load(); }
    catch (requestError) { setError(errorMessage(requestError)); }
    finally { setEnrolling(false); }
  };
  if (!data && !error) return <LoadingSpinner label="Loading course" />;
  if (!data) return <Alert>{error}</Alert>;
  const { course, lessons } = data;
  return <>
    <PageHeader eyebrow={`${course.category} · ${course.level}`} title={course.title} description={course.description}
      action={!course.is_enrolled ? <Button loading={enrolling} onClick={enroll}>Enroll now</Button> : <Link to={`/student/lessons/${id}`} className="btn-primary">Start learning</Link>} />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <Card className="overflow-hidden"><div className="border-b border-slate-100 p-5"><h2 className="font-bold">Course content</h2><p className="mt-1 text-sm text-slate-500">{lessons.length} available lessons</p></div><div className="divide-y divide-slate-100">{lessons.map((lesson) => <div key={lesson.id} className="flex items-center gap-3 p-4"><span className="grid size-8 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{lesson.position}</span><div><p className="font-medium">{lesson.title}</p><p className="text-xs text-slate-400">{lesson.duration_minutes} minutes</p></div></div>)}</div></Card>
      <div className="space-y-3"><Card className="p-5"><p className="text-sm text-slate-500">Instructor</p><p className="mt-2 font-bold">{course.teacher_name}</p></Card>{course.is_enrolled && <><Link to={`/student/lessons/${id}`} className="btn-secondary w-full justify-start"><BookOpen size={18} /> Lessons & materials</Link><Link to={`/student/assignments?course=${id}`} className="btn-secondary w-full justify-start"><ClipboardList size={18} /> Assignments</Link><Link to={`/student/quizzes?course=${id}`} className="btn-secondary w-full justify-start"><Trophy size={18} /> Quizzes</Link></>}</div>
    </div>
  </>;
}
