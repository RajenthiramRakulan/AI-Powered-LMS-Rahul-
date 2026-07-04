import { ShieldX } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { dashboardPathFor } from "../utils/auth";

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const location = useLocation();
  const dashboard = dashboardPathFor(user?.role);

  return (
    <main className="grid min-h-screen place-items-center bg-brand-50 p-6 text-center">
      <section className="card w-full max-w-lg p-8">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldX size={32} />
        </span>
        <p className="mt-5 text-sm font-bold uppercase tracking-wider text-amber-600">403</p>
        <h1 className="mt-2 text-3xl font-extrabold text-ink">Access not permitted</h1>
        <p className="mt-3 leading-7 text-slate-500">
          Your account does not have permission to open
          {location.state?.from ? ` ${location.state.from}` : " this page"}.
        </p>
        <Link to={dashboard} replace className="btn-primary mt-7">
          Return to my dashboard
        </Link>
      </section>
    </main>
  );
}
