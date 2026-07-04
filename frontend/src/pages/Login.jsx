import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";
import AuthShell from "../components/AuthShell";
import LoadingSpinner from "../components/LoadingSpinner";
import { Alert } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import { dashboardPathFor } from "../utils/auth";

export default function Login() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (authLoading) return <LoadingSpinner fullPage label="Restoring your session" />;
  if (user) return <Navigate to={dashboardPathFor(user.role)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user: authenticatedUser } = await login(form);
      navigate(
        typeof location.state?.from === "string"
          ? location.state.from
          : dashboardPathFor(authenticatedUser.role),
        { replace: true },
      );
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <p className="font-semibold text-brand-600">Welcome back</p>
      <h2 className="mt-1 text-3xl font-bold text-ink">Sign in to LearnAI</h2>
      <p className="mt-2 text-slate-500">Enter your account credentials to continue.</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {location.state?.message && <Alert type="success">{location.state.message}</Alert>}
        {error && <Alert>{error}</Alert>}
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          minLength="8"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          placeholder="Enter your password"
        />
        <Button type="submit" loading={loading} className="w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Need an account?{" "}
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/register">
          Register
        </Link>
      </p>
    </AuthShell>
  );
}
