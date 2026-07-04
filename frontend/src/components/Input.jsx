import { forwardRef, useId } from "react";
import { cn } from "../utils/cn";

const Input = forwardRef(function Input({
  label,
  error,
  hint,
  className,
  id,
  ...props
}, ref) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const descriptionId = error || hint ? `${inputId}-description` : undefined;

  return (
    <label htmlFor={inputId} className="block">
      {label && <span className="label">{label}</span>}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionId}
          className={cn("field", error && "border-red-400 pr-10 focus:border-red-500 focus:ring-red-100", className)}
          {...props}
        />
        {error && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-bold text-red-500">!</span>
        )}
      </div>
      {(error || hint) && (
        <span id={descriptionId} className={cn("mt-1.5 block text-xs", error ? "text-red-600" : "text-slate-500")}>
          {error || hint}
        </span>
      )}
    </label>
  );
});

export default Input;
