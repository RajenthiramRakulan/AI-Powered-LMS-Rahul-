import { LoaderCircle } from "lucide-react";
import { cn } from "../utils/cn";

const variants = {
  primary: "bg-brand-600 text-white shadow-sm shadow-brand-200 hover:-translate-y-0.5 hover:bg-brand-700 hover:shadow-md hover:shadow-brand-200 focus-visible:ring-brand-200 active:translate-y-0",
  secondary: "border border-slate-200 bg-white text-slate-700 shadow-sm hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-brand-100 active:translate-y-0",
  danger: "bg-red-600 text-white shadow-sm shadow-red-200 hover:-translate-y-0.5 hover:bg-red-700 hover:shadow-md focus-visible:ring-red-200 active:translate-y-0",
  ghost: "text-slate-600 hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-brand-100",
  cyan: "bg-accent-500 text-white shadow-sm shadow-cyan-200 hover:-translate-y-0.5 hover:bg-accent-600 hover:shadow-md focus-visible:ring-cyan-100 active:translate-y-0",
};

const sizes = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3",
};

export default function Button({
  children,
  className,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-4 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />}
      {children}
    </button>
  );
}
