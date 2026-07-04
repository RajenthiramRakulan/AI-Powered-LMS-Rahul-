import { BrainCircuit, CheckCircle2, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_NAME } from "../utils/constants";

export default function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-blue-950 via-brand-700 to-accent-600 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-28 -top-28 size-96 rounded-full bg-cyan-300/20 blur-2xl" />
        <div className="absolute -bottom-36 -left-24 size-96 rounded-full bg-blue-950/40 blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff20_1px,transparent_1px)] bg-[size:24px_24px]" />
        <Link to="/login" className="relative flex items-center gap-3 text-xl font-bold">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/15 shadow-lg ring-1 ring-white/20">
            <GraduationCap />
          </span>
          {APP_NAME}
        </Link>
        <div className="relative max-w-lg">
          <div className="mb-6 grid size-16 place-items-center rounded-2xl bg-white/10 shadow-xl ring-1 ring-white/15 backdrop-blur">
            <BrainCircuit size={34} />
          </div>
          <h1 className="text-5xl font-extrabold leading-tight tracking-tight">
            Learning that adapts to every ambition.
          </h1>
          <p className="mt-5 text-lg leading-8 text-blue-100">
            Courses, assessments, progress, and AI learning support in one focused workspace.
          </p>
          <div className="mt-8 space-y-3 text-blue-50">
            {["Secure role-based workspaces", "Gemini-powered learning tools", "Measurable course progress"].map((item) => (
              <p key={item} className="flex items-center gap-3">
                <CheckCircle2 size={19} /> {item}
              </p>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-blue-200">A modern workspace for teaching and learning.</p>
      </aside>
      <main className="relative flex items-center justify-center bg-gradient-to-b from-white to-brand-50/40 p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/login" className="mb-10 flex items-center gap-2 text-lg font-bold text-brand-700 lg:hidden">
            <GraduationCap /> {APP_NAME}
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
