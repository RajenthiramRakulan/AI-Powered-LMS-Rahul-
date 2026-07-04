import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../../components/Card";
import { ProgressBar } from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function MyCourses() {
  const { courses, loading, error } = useStudentCourses();
  if (loading) return <LoadingSpinner label="Loading your courses" />;
  return <>
    <PageHeader eyebrow="Student" title="My Courses" description="Continue learning and track progress across enrolled courses."
      action={<Link to="/student/courses" className="btn-primary">Browse courses</Link>} />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    {!courses.length ? <EmptyState icon={BookOpen} title="No enrolled courses" text="Browse the course library and enroll to begin." action={<Link to="/student/courses" className="btn-primary">Browse courses</Link>} /> :
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{courses.map((course) => <Card key={course.id} className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{course.category}</p><h2 className="mt-2 text-lg font-bold">{course.title}</h2><p className="mt-2 text-sm text-slate-500">{course.teacher_name}</p><div className="mt-5"><ProgressBar value={course.progress_percentage} /></div><div className="mt-5 flex gap-2"><Link to={`/student/courses/${course.id}`} className="btn-secondary flex-1 text-sm">Overview</Link><Link to={`/student/lessons/${course.id}`} className="btn-primary flex-1 text-sm">Continue</Link></div></Card>)}</div>}
  </>;
}
