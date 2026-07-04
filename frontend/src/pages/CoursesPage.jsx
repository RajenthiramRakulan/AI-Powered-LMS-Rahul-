import { useEffect, useState } from "react";
import { BookOpen, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { coursesApi, errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Alert, EmptyState, Loading, PageHeader } from "../components/ui";

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const canCreate = user.role !== "student";
  useEffect(() => {
    const timer = setTimeout(() => coursesApi.list({ search }).then(({ data }) => setCourses(data.courses)).catch((e) => setError(errorMessage(e))), 250);
    return () => clearTimeout(timer);
  }, [search]);
  return (
    <>
      <PageHeader eyebrow="Learning library" title="Courses" description={canCreate ? "Create and manage structured learning experiences." : "Explore courses and grow your skills."}
        action={canCreate && <Link to="/courses/new" className="btn-primary"><Plus size={18} /> New course</Link>} />
      <div className="relative mb-6 max-w-md"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input className="field pl-10" placeholder="Search title or category…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {error && <Alert>{error}</Alert>}
      {!courses ? <Loading label="Loading courses" /> : courses.length === 0
        ? <EmptyState icon={BookOpen} title="No courses found" text="Try another search or create the first course." />
        : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{courses.map((course) => (
          <Link to={`/courses/${course.id}`} key={course.id} className="card overflow-hidden hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex h-36 items-end bg-gradient-to-br from-brand-600 to-blue-900 p-5 text-white">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium capitalize">{course.level}</span>
            </div>
            <div className="p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wider text-brand-600">{course.category}</span><span className="text-xs capitalize text-slate-400">{course.status}</span></div>
              <h2 className="mt-2 text-lg font-bold">{course.title}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{course.description}</p>
              <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 text-xs text-slate-500"><span>{course.teacher_name}</span><span>{course.lesson_count} lessons · {course.student_count} students</span></div>
            </div>
          </Link>
        ))}</div>}
    </>
  );
}
