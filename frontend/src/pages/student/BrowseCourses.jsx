import { useEffect, useState } from "react";
import { BookOpen, Search, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { coursesApi, errorMessage } from "../../services/api";

export default function BrowseCourses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      coursesApi.list(search ? { search } : {})
        .then(({ data }) => setCourses(data.courses))
        .catch((requestError) => setError(errorMessage(requestError)))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const enroll = async (course) => {
    setEnrolling(course.id); setError("");
    try {
      await coursesApi.enroll(course.id);
      setSuccess(`You are enrolled in ${course.title}`);
    } catch (requestError) {
      const message = errorMessage(requestError);
      if (message.includes("already enrolled")) setSuccess(message);
      else setError(message);
    } finally { setEnrolling(null); }
  };
  return <>
    <PageHeader eyebrow="Student" title="Browse Courses" description="Discover published courses and enroll to begin learning." />
    <div className="mb-5 space-y-3">{error && <Alert>{error}</Alert>}{success && <Alert type="success">{success}</Alert>}</div>
    <div className="relative mb-6 max-w-md"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input className="field pl-10" placeholder="Search courses or categories…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
    {loading ? <LoadingSpinner label="Finding courses" /> : !courses.length ? <EmptyState icon={BookOpen} title="No courses found" text="Try a different search." /> :
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{courses.map((course) => <Card key={course.id} className="overflow-hidden"><div className="h-32 bg-gradient-to-br from-brand-600 to-blue-900 p-5 text-white"><span className="rounded-full bg-white/15 px-3 py-1 text-xs capitalize">{course.level}</span></div><div className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{course.category}</p><h2 className="mt-2 text-lg font-bold">{course.title}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{course.description}</p><p className="mt-4 text-xs text-slate-400">{course.teacher_name} · {course.lesson_count} lessons</p><div className="mt-5 flex gap-2"><Link to={`/student/courses/${course.id}`} className="btn-secondary flex-1 text-sm">Details</Link><Button className="flex-1" loading={enrolling === course.id} onClick={() => enroll(course)}><UserPlus size={17} /> Enroll</Button></div></div></Card>)}</div>}
  </>;
}
