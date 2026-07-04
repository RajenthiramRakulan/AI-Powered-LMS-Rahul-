import { ArrowLeft, SearchX } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-brand-50 p-6 text-center">
      <section className="card w-full max-w-lg p-8">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <SearchX size={32} />
        </span>
        <p className="mt-5 text-sm font-bold uppercase tracking-wider text-brand-600">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-ink">Page not found</h1>
        <p className="mt-3 leading-7 text-slate-500">
          The address may be incorrect, or the page may have moved.
        </p>
        <Link to="/" className="btn-primary mt-7">
          <ArrowLeft size={18} /> Return home
        </Link>
      </section>
    </main>
  );
}
