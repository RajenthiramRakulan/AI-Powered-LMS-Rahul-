import { useEffect, useState } from "react";
import { CalendarDays, ClipboardList } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { assignmentsApi, errorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function Assignments() {
  const [searchParams] = useSearchParams();
  const { courses, loading: coursesLoading, error: courseError } = useStudentCourses();
  const [courseId, setCourseId] = useState(searchParams.get("course") || "");
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(Boolean(searchParams.get("course")));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courseId) return;
    assignmentsApi.listByCourse(courseId)
      .then(({ data }) => setAssignments(data.assignments))
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [courseId]);
  if (coursesLoading) return <LoadingSpinner label="Loading assignments" />;
  return <>
    <PageHeader eyebrow="Student" title="Assignments" description="Review coursework, deadlines, and submit your work." />
    {(error || courseError) && <div className="mb-5"><Alert>{error || courseError}</Alert></div>}
    <label className="mb-6 block max-w-lg"><span className="label">Course</span><select className="field" value={courseId} onChange={(event) => { setAssignments([]); setLoading(Boolean(event.target.value)); setCourseId(event.target.value); }}><option value="">Choose an enrolled course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
    {loading ? <LoadingSpinner label="Loading course assignments" /> : !courseId ? <EmptyState icon={ClipboardList} title="Choose a course" text="Select an enrolled course to view its assignments." /> : !assignments.length ? <EmptyState icon={ClipboardList} title="No assignments" text="There are no published assignments for this course." /> :
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{assignments.map((assignment) => <Card key={assignment.id} className="p-5"><div className="flex items-start justify-between gap-3"><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{assignment.max_score} points</span><span className="text-xs capitalize text-slate-400">{assignment.status}</span></div><h2 className="mt-4 text-lg font-bold">{assignment.title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{assignment.description}</p><p className="mt-4 flex items-center gap-2 text-xs text-amber-700"><CalendarDays size={15} /> Due {formatDate(assignment.due_at)}</p><Link to={`/student/assignments/${assignment.id}/submit`} className="btn-primary mt-5 w-full">View & submit</Link></Card>)}</div>}
  </>;
}
