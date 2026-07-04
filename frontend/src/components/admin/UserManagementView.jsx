import { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, Search, ShieldBan, Trash2, UserCheck } from "lucide-react";
import Button from "../Button";
import Input from "../Input";
import LoadingSpinner from "../LoadingSpinner";
import Modal from "../Modal";
import { Alert, PageHeader } from "../ui";
import { errorMessage, usersApi } from "../../services/api";
import { formatDate } from "../../utils/format";

const blankForm = {
  name: "",
  email: "",
  password: "",
  role: "student",
};

export default function UserManagementView({
  title,
  description,
  roleFilter,
  defaultRole = "student",
  eyebrow = "Super Admin",
}) {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [role, setRole] = useState(roleFilter || "");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...blankForm, role: defaultRole });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await usersApi.list({
        page,
        limit: 20,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(status ? { status } : {}),
        ...((roleFilter || role) ? { role: roleFilter || role } : {}),
      });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, role, roleFilter, search, status]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 250);
    return () => clearTimeout(timer);
  }, [loadUsers, refresh]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...blankForm, role: roleFilter || defaultRole });
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({ name: user.name, email: user.email, password: "", role: user.role });
    setModalOpen(true);
  };

  const saveUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) {
        const payload = {
          name: form.name,
          email: form.email,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        };
        await usersApi.update(editing.id, payload);
        setSuccess("User updated successfully");
      } else {
        await usersApi.create(form);
        setSuccess("User created successfully");
      }
      setModalOpen(false);
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user) => {
    setError("");
    try {
      const nextStatus = user.status === "active" ? "blocked" : "active";
      await usersApi.updateStatus(user.id, nextStatus);
      setSuccess(nextStatus === "blocked" ? "User blocked" : "User unblocked");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Delete ${user.name}? This action cannot be undone.`)) return;
    setError("");
    try {
      await usersApi.remove(user.id);
      setSuccess("User deleted successfully");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        action={<Button onClick={openCreate}><Plus size={18} /> Add {roleFilter || "user"}</Button>}
      />
      <div className="mb-5 space-y-3">
        {error && <Alert>{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}
      </div>
      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              className="field pl-10"
              placeholder="Search name or email…"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
          </div>
          {!roleFilter && (
            <select className="field" value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}>
              <option value="">All roles</option>
              <option value="admin">Admins</option>
              <option value="teacher">Teachers</option>
              <option value="student">Students</option>
            </select>
          )}
          <select className="field" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>

        {loading ? <LoadingSpinner label="Loading users" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{user.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{user.email}</p>
                    </td>
                    <td className="px-5 py-4 capitalize">{user.role.replace("_", " ")}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        user.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : user.status === "blocked"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      }`}>{user.status}</span>
                    </td>
                    <td className="px-5 py-4 text-slate-500">{formatDate(user.created_at)}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button title="Edit" onClick={() => openEdit(user)} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><Edit3 size={17} /></button>
                        <button title={user.status === "active" ? "Block" : "Activate"} onClick={() => toggleStatus(user)} className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700">
                          {user.status === "active" ? <ShieldBan size={17} /> : <UserCheck size={17} />}
                        </button>
                        <button title="Delete" onClick={() => deleteUser(user)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!users.length && <div className="p-10 text-center text-sm text-slate-500">No users match these filters.</div>}
          </div>
        )}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
          <span className="text-slate-500">{pagination.total || 0} users</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <Button size="sm" variant="secondary" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${editing.name}` : `Create ${roleFilter || "user"}`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={saveUser} className="space-y-4">
          <Input label="Full name" required minLength="2" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <Input label="Email address" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <Input
            label={editing ? "New password (optional)" : "Temporary password"}
            type="password"
            required={!editing}
            minLength="8"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <label>
            <span className="label">Role</span>
            <select disabled={Boolean(roleFilter)} className="field" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              <option value="super_admin" disabled>Super Admin</option>
              <option value="admin">Administrator</option>
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
            </select>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save changes" : "Create user"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
