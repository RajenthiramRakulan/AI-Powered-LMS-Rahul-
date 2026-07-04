import { Bell, BookOpen, GraduationCap, UserCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import {
  DashboardHeader, EmptyMessage, SectionCard, StatCard,
} from "../../components/DashboardUI";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";
import { useDashboardData } from "../../utils/useDashboardData";

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useDashboardData();
  if (loading) return <LoadingSpinner label="Loading administration dashboard" />;
  const stats = data?.stats || {};

  return (
    <>
      <DashboardHeader
        eyebrow="Administration"
        title={`Hello, ${user.name.split(" ")[0]}`}
        description="Keep teaching teams, students, courses, and communication running smoothly."
      />
      {error && <div className="mb-5"><Alert>{error}</Alert></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Teachers" value={stats.teachers} icon={GraduationCap} />
        <StatCard label="Students" value={stats.students} icon={Users} color="emerald" />
        <StatCard label="Courses" value={stats.courses} icon={BookOpen} color="violet" />
        <StatCard label="Active users" value={stats.active_users} icon={UserCheck} color="amber" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <SectionCard
          id="notifications"
          title="Recent notifications"
          description="Your latest platform communication"
          action={<Bell className="text-brand-600" size={20} />}
        >
          {data?.notifications?.length ? (
            <div className="divide-y divide-slate-100">
              {data.notifications.map((notification) => (
                <div key={notification.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-ink">{notification.title}</p>
                    <span className="rounded-full bg-brand-50 px-2 py-1 text-xs capitalize text-brand-700">
                      {notification.type}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-slate-500">{notification.message}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    To {notification.recipient_name} · {formatDate(notification.created_at)}
                  </p>
                </div>
              ))}
            </div>
          ) : <EmptyMessage>No recent notifications.</EmptyMessage>}
        </SectionCard>

        <SectionCard
          title="Recent courses"
          description="Newest courses across the platform"
          action={<Link to="/courses" className="text-sm font-semibold text-brand-600">Manage</Link>}
        >
          {data?.courses?.length ? (
            <div className="space-y-3">
              {data.courses.map((course) => (
                <Link key={course.id} to={`/courses/${course.id}`} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:border-brand-200">
                  <span>
                    <strong className="block text-sm text-ink">{course.title}</strong>
                    <span className="mt-1 block text-xs text-slate-500">{course.teacher_name}</span>
                  </span>
                  <span className="text-xs text-slate-400">{course.student_count} students</span>
                </Link>
              ))}
            </div>
          ) : <EmptyMessage>No courses available.</EmptyMessage>}
        </SectionCard>
      </div>
    </>
  );
}
