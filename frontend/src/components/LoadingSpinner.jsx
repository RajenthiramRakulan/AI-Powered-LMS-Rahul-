import { LoaderCircle } from "lucide-react";
import { cn } from "../utils/cn";

export default function LoadingSpinner({ label = "Loading", fullPage = false, className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-slate-500",
        fullPage ? "min-h-screen" : "min-h-48",
        className,
      )}
    >
      <span className="relative grid size-12 place-items-center rounded-2xl bg-white shadow-lg shadow-brand-100">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-100 opacity-50" />
        <LoaderCircle aria-hidden="true" className="relative animate-spin text-brand-600" size={24} />
      </span>
      <span className="text-sm font-medium">{label}&hellip;</span>
    </div>
  );
}
