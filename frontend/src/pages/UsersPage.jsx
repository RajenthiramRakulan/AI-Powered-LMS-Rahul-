import { useCallback, useEffect, useState } from "react";
import { Plus, UserRound } from "lucide-react";
import { errorMessage, usersApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Alert, Loading, Modal, PageHeader } from "../components/ui";

export default function UsersPage() {
  const { user: current } = useAuth();
  const [users, setUsers] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });
  const [error, setError] = useState("");
  const load = useCallback(() => usersApi.list().then(({ data }) => setUsers(data.users)).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);
  const create = async (e) => { e.preventDefault(); try { await usersApi.create(form); setOpen(false); setForm({ name: "", email: "", password: "", role: "student" }); load(); } catch (err) { setError(errorMessage(err)); } };
  const toggle = async (person) => { try { await usersApi.updateStatus(person.id, person.status === "active" ? "blocked" : "active"); load(); } catch (e) { setError(errorMessage(e)); } };
  return <>
    <PageHeader eyebrow="Administration" title="People" description="Manage access for teachers, students, and administrators."
      action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus size={18} /> Add person</button>} />
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}
    {!users ? <Loading label="Loading people" /> : <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Person</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4 text-right">Action</th></tr></thead><tbody>
      {users.map((person) => <tr key={person.id} className="border-b border-slate-100 last:border-0"><td className="p-4"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-600"><UserRound size={17} /></span><span><strong className="block">{person.name}</strong><small className="text-slate-500">{person.email}</small></span></div></td><td className="p-4 capitalize">{person.role.replace("_", " ")}</td><td className="p-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${person.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{person.is_active ? "Active" : "Disabled"}</span></td><td className="p-4 text-right">{person.role !== "super_admin" && <button onClick={() => toggle(person)} className="text-sm font-semibold text-brand-600">{person.is_active ? "Disable" : "Enable"}</button>}</td></tr>)}
    </tbody></table></div>}
    <Modal open={open} title="Add a person" onClose={() => setOpen(false)}><form onSubmit={create} className="space-y-4">
      <label><span className="label">Full name</span><input required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label><span className="label">Email</span><input required type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      <label><span className="label">Temporary password</span><input required minLength="8" type="password" className="field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
      <label><span className="label">Role</span><select className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="student">Student</option><option value="teacher">Teacher</option>{current.role === "super_admin" && <option value="admin">Administrator</option>}</select></label>
      <button className="btn-primary">Create account</button>
    </form></Modal>
  </>;
}
