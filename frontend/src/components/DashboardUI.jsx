import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "./Card";
import { cn } from "../utils/cn";
import { formatNumber } from "../utils/format";

const iconColors = {
  blue: "bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600",
  emerald: "bg-emerald-50 text-emerald-600",
  violet: "bg-violet-50 text-violet-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
};

export function DashboardHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700">{eyebrow}</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl leading-6 text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, color = "blue", detail }) {
  const numericValue = Number(value);
  const displayValue = Number.isFinite(numericValue) ? formatNumber(numericValue) : value;
  return (
    <Card className="group relative overflow-hidden p-5 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-100/60">
      <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-600 to-accent-500 opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-ink">{displayValue}</p>
          {detail && <p className="mt-2 text-xs text-slate-400">{detail}</p>}
        </div>
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl transition-transform group-hover:scale-110", iconColors[color])}>
          <Icon aria-hidden="true" size={21} />
        </span>
      </div>
    </Card>
  );
}

export function SectionCard({ title, description, action, children, id, className }) {
  return (
    <Card id={id} className={cn("overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50/70 to-white px-5 py-4">
        <div>
          <h2 className="font-bold text-ink">{title}</h2>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

export function QuickAction({ to, icon: Icon, title, description }) {
  return (
    <Link
      to={to}
      className="group relative flex items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 via-blue-600 to-accent-500 p-5 text-white shadow-lg shadow-brand-200/70 hover:-translate-y-0.5 hover:shadow-xl"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15">
        <Icon size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block">{title}</strong>
        <span className="mt-0.5 block text-sm text-blue-100">{description}</span>
      </span>
      <ArrowRight className="transition-transform group-hover:translate-x-1" size={20} />
    </Link>
  );
}

export function EmptyMessage({ children }) {
  return (
    <div className="rounded-xl border border-dashed border-brand-200 bg-brand-50/30 px-4 py-8 text-center text-sm text-slate-500">
      {children}
    </div>
  );
}

export function ProgressBar({ value }) {
  const percentage = Math.min(Math.max(Number(value || 0), 0), 100);
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-[width] duration-500" style={{ width: `${percentage}%` }} />
      </div>
      <p className="mt-1.5 text-xs font-medium text-slate-500">{Math.round(percentage)}% complete</p>
    </div>
  );
}
