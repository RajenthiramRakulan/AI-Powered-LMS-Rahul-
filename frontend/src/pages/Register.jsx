import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";
import AuthShell from "../components/AuthShell";
import LoadingSpinner from "../components/LoadingSpinner";
import { Alert } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import { dashboardPathFor } from "../utils/auth";

export default function Register() {
  const { user, loading: authLoading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (authLoading) return <LoadingSpinner fullPage label="Restoring your session" />;
  if (user) return <Navigate to={dashboardPathFor(user.role)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const result = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      });
      if (result.requires_approval) {
        navigate("/login", { replace: true, state: { message: result.message } });
      } else {
        navigate(dashboardPathFor(result.user.role), { replace: true });
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <p className="font-semibold text-brand-600">Create your account</p>
      <h2 className="mt-1 text-3xl font-bold text-ink">Join LearnAI</h2>
      <p className="mt-2 text-slate-500">Students activate instantly. Teacher accounts require approval.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input
          label="Full name"
          autoComplete="name"
          required
          minLength="2"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <label className="block">
          <span className="label">Register as</span>
          <select
            className="field"
            value={form.role}
            onChange={(event) => setForm({ ...form, role: event.target.value })}
          >
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
          </select>
          <span className="mt-1.5 block text-xs text-slate-500">
            Admin accounts are created securely by a super administrator.
          </span>
        </label>
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength="8"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          hint="Use at least 8 characters."
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          minLength="8"
          value={form.confirmPassword}
          onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
        />
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already registered?{" "}
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/login">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
