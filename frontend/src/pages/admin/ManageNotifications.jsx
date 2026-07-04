import { useCallback, useEffect, useState } from "react";
import { Bell, Plus, Search, Trash2 } from "lucide-react";
import Button from "../../components/Button";
import Input from "../../components/Input";
import LoadingSpinner from "../../components/LoadingSpinner";
import Modal from "../../components/Modal";
import { Alert, PageHeader } from "../../components/ui";
import { coursesApi, errorMessage, notificationsApi, usersApi } from "../../services/api";
import { formatDate } from "../../utils/format";

const initialForm = {
  title: "",
  message: "",
  type: "system",
  action_url: "",
  target: "user",
  user_id: "",
  course_id: "",
};

export default function ManageNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [form, setForm] = useState(initialForm);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await notificationsApi.list({
        page,
        limit: 20,
        ...(search ? { search } : {}),
        ...(type ? { type } : {}),
      });
      setNotifications(data.notifications);
      setPagination(data.pagination);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, search, type]);

  useEffect(() => {
    const timer = setTimeout(loadNotifications, 250);
    return () => clearTimeout(timer);
  }, [loadNotifications, refresh]);

  useEffect(() => {
    Promise.all([
      usersApi.list({ limit: 100 }),
      coursesApi.list({ limit: 100 }),
    ]).then(([userResponse, courseResponse]) => {
      setUsers(userResponse.data.users);
      setCourses(courseResponse.data.courses);
    }).catch((requestError) => setError(errorMessage(requestError)));
  }, []);

  const createNotification = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        message: form.message,
        type: form.type,
        ...(form.action_url ? { action_url: form.action_url } : {}),
        ...(form.target === "user" ? { user_id: Number(form.user_id) } : {}),
        ...(form.target === "course" ? { course_id: Number(form.course_id) } : {}),
        ...(form.target === "all" ? { send_to_all: true } : {}),
      };
      const { data } = await notificationsApi.create(payload);
      setSuccess(`${data.recipient_count} notification${data.recipient_count === 1 ? "" : "s"} sent`);
      setForm(initialForm);
      setModalOpen(false);
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteNotification = async (notification) => {
    if (!window.confirm(`Delete notification "${notification.title}"?`)) return;
    try {
      await notificationsApi.remove(notification.id);
      setSuccess("Notification deleted");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Manage Notifications"
        description="Send announcements to individuals, enrolled course students, or every active user."
        action={<Button onClick={() => setModalOpen(true)}><Plus size={18} /> New notification</Button>}
      />
      <div className="mb-5 space-y-3">
        {error && <Alert>{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}
      </div>
      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[1fr_200px]">
          <div className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input className="field pl-10" placeholder="Search notifications…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div>
          <select className="field" value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}>
            <option value="">All types</option>
            {["course", "assignment", "quiz", "material", "ai", "system"].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        {loading ? <LoadingSpinner label="Loading notifications" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-400"><tr><th className="px-5 py-3">Notification</th><th className="px-5 py-3">Recipient</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Sent</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{notifications.map((notification) => (
                <tr key={notification.id}>
                  <td className="px-5 py-4"><strong className="block text-ink">{notification.title}</strong><span className="mt-1 block max-w-sm truncate text-xs text-slate-500">{notification.message}</span></td>
                  <td className="px-5 py-4">{notification.recipient_name}<span className="block text-xs text-slate-400">{notification.recipient_email}</span></td>
                  <td className="px-5 py-4 capitalize">{notification.type}</td>
                  <td className="px-5 py-4"><span className={`rounded-full px-2 py-1 text-xs ${notification.read_at ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{notification.read_at ? "Read" : "Unread"}</span></td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(notification.created_at)}</td>
                  <td className="px-5 py-4 text-right"><button onClick={() => deleteNotification(notification)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button></td>
                </tr>
              ))}</tbody>
            </table>
            {!notifications.length && <div className="p-10 text-center text-slate-500"><Bell className="mx-auto mb-2 text-slate-300" />No notifications found.</div>}
          </div>
        )}
        <div className="flex justify-between border-t border-slate-100 p-4 text-sm"><span className="text-slate-500">{pagination.total} records</span><div className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>
      </div>

      <Modal open={modalOpen} title="Create notification" onClose={() => setModalOpen(false)}>
        <form onSubmit={createNotification} className="space-y-4">
          <Input label="Title" required minLength="3" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <label><span className="label">Message</span><textarea required minLength="3" rows="5" className="field" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">Type</span><select className="field" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{["course", "assignment", "quiz", "material", "ai", "system"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label><span className="label">Audience</span><select className="field" value={form.target} onChange={(event) => setForm({ ...form, target: event.target.value })}><option value="user">Individual user</option><option value="course">Course students</option><option value="all">All active users</option></select></label>
          </div>
          {form.target === "user" && <label><span className="label">Recipient</span><select required className="field" value={form.user_id} onChange={(event) => setForm({ ...form, user_id: event.target.value })}><option value="">Choose a user</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name} — {user.role}</option>)}</select></label>}
          {form.target === "course" && <label><span className="label">Course</span><select required className="field" value={form.course_id} onChange={(event) => setForm({ ...form, course_id: event.target.value })}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>}
          <Input label="Action URL (optional)" placeholder="/courses/12" value={form.action_url} onChange={(event) => setForm({ ...form, action_url: event.target.value })} />
          <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit" loading={saving}>Send notification</Button></div>
        </form>
      </Modal>
    </>
  );
}
