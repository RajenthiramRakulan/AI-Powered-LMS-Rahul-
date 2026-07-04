import { CheckCircle2, CircleAlert, Info } from "lucide-react";
import Card from "./Card";

export { default as Loading } from "./LoadingSpinner";
export { default as Modal } from "./Modal";

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl leading-6 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <Card className="flex min-h-64 flex-col items-center justify-center border-dashed bg-gradient-to-b from-white to-brand-50/40 p-8 text-center">
      {Icon && (
        <div className="mb-4 rounded-2xl bg-white p-4 text-brand-600 shadow-lg shadow-brand-100">
          <Icon size={28} />
        </div>
      )}
      <h2 className="font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-slate-500">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function Alert({ children, type = "error" }) {
  const variants = {
    success: {
      styles: "border-emerald-200 bg-emerald-50 text-emerald-800",
      icon: CheckCircle2,
    },
    info: {
      styles: "border-cyan-200 bg-accent-50 text-cyan-800",
      icon: Info,
    },
    error: {
      styles: "border-red-200 bg-red-50 text-red-800",
      icon: CircleAlert,
    },
  };
  const selected = variants[type] || variants.error;
  const Icon = selected.icon;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${selected.styles}`}
    >
      <Icon className="mt-0.5 shrink-0" size={18} />
      <div className="min-w-0 leading-5">{children}</div>
    </div>
  );
}
