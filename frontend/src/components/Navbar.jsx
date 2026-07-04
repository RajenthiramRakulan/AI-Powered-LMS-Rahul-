import { GraduationCap, Menu } from "lucide-react";
import { APP_NAME } from "../utils/constants";

export default function Navbar({ onMenuOpen }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center border-b border-slate-200/80 bg-white/85 px-4 shadow-sm shadow-slate-200/30 backdrop-blur-xl lg:hidden">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onMenuOpen}
        className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
      >
        <Menu />
      </button>
      <span className="ml-3 flex items-center gap-2 font-bold text-ink">
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-600 to-accent-500 text-white">
          <GraduationCap size={18} />
        </span>
        {APP_NAME}
      </span>
    </header>
  );
}
