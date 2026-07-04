import { useEffect, useId, useRef, useState } from "react";
import { FileCheck2, UploadCloud, X } from "lucide-react";
import { cn } from "../utils/cn";

export default function FileUpload({
  accept,
  file,
  helpText,
  label = "Upload file",
  onChange,
  required = false,
  className,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = "";
  }, [file]);

  const selectFile = (selectedFile) => {
    if (selectedFile) onChange(selectedFile);
  };

  return (
    <div className={className}>
      <span className="label">{label}</span>
      <label
        htmlFor={inputId}
        className={cn(
          "group flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-6 text-center transition-all",
          dragging
            ? "border-accent-500 bg-accent-50"
            : "border-brand-200 bg-gradient-to-b from-white to-brand-50/50 hover:border-brand-400 hover:bg-brand-50",
        )}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFile(event.dataTransfer.files[0]);
        }}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          aria-required={required}
          accept={accept}
          className="sr-only"
          onChange={(event) => selectFile(event.target.files[0])}
        />
        {file ? (
          <>
            <span className="grid size-11 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
              <FileCheck2 size={22} />
            </span>
            <span className="mt-3 max-w-full truncate text-sm font-semibold text-ink">{file.name}</span>
            <span className="mt-1 text-xs text-slate-500">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </span>
          </>
        ) : (
          <>
            <span className="grid size-11 place-items-center rounded-xl bg-brand-100 text-brand-700 transition-transform group-hover:-translate-y-1">
              <UploadCloud size={22} />
            </span>
            <span className="mt-3 text-sm font-semibold text-ink">
              Drop a file here or <span className="text-brand-600">browse</span>
            </span>
            {helpText && <span className="mt-1 text-xs leading-5 text-slate-500">{helpText}</span>}
          </>
        )}
      </label>
      {file && (
        <button
          type="button"
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600"
          onClick={() => onChange(null)}
        >
          <X size={14} /> Remove file
        </button>
      )}
    </div>
  );
}
