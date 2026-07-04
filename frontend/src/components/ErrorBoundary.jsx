import { Component } from "react";
import { CircleAlert, RefreshCw } from "lucide-react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) console.error("Uncaught UI error", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="grid min-h-screen place-items-center bg-brand-50 p-6">
        <section className="card w-full max-w-lg p-8 text-center" role="alert">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600">
            <CircleAlert size={28} />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-ink">Something went wrong</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            The page encountered an unexpected problem. Your account and saved data are safe.
          </p>
          <button
            type="button"
            className="btn-primary mt-6"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={18} /> Reload application
          </button>
        </section>
      </main>
    );
  }
}
