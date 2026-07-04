import { NavLink } from "react-router-dom";
import {
  BookOpen, BrainCircuit, GraduationCap, LayoutDashboard, LogOut, Users, X,
} from "lucide-react";
import { APP_NAME, ROLE_LABELS } from "../utils/constants";
import { cn } from "../utils/cn";
import { dashboardPathFor } from "../utils/auth";

function SidebarContent({ user, logout, onNavigate, navigation }) {
  const canManageUsers = ["super_admin", "admin"].includes(user.role);
  const defaultLinks = [
    { to: dashboardPathFor(user.role), label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/courses", label: "Courses", icon: BookOpen },
    { to: "/ai-tutor", label: user.role === "student" ? "AI Tutor" : "AI Studio", icon: BrainCircuit },
    ...(canManageUsers ? [{ to: "/users", label: "People", icon: Users }] : []),
  ];
  const links = navigation || defaultLinks;

  return (
    <>
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-lg shadow-brand-200/60">
          <GraduationCap size={24} />
        </span>
        <div>
          <strong className="text-lg text-ink">{APP_NAME}</strong>
          <p className="text-xs text-slate-400">Smarter learning</p>
        </div>
      </div>
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) => cn(
              "group relative flex items-center gap-3 overflow-hidden rounded-xl px-3.5 py-3 text-sm font-semibold",
              isActive
                ? "bg-gradient-to-r from-brand-50 to-accent-50 text-brand-700 shadow-sm"
                : "text-slate-600 hover:translate-x-0.5 hover:bg-slate-50 hover:text-ink",
            )}
          >
            <Icon aria-hidden="true" className="shrink-0 transition-transform group-hover:scale-110" size={19} />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 flex items-center gap-3 px-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-100 to-accent-100 font-bold text-brand-700 ring-2 ring-white">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="text-xs text-slate-400">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={17} /> Sign out
        </button>
      </div>
    </>
  );
}

export default function Sidebar({ user, logout, mobileOpen, onClose, navigation }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200/80 bg-white/95 shadow-xl shadow-slate-200/30 backdrop-blur-xl lg:flex">
        <SidebarContent user={user} logout={logout} navigation={navigation} />
      </aside>
      <div
        aria-hidden={!mobileOpen}
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
        onMouseDown={onClose}
      >
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className={cn(
            "relative flex h-full w-[min(19rem,88vw)] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute right-3 top-3 z-10 rounded-xl p-2 text-slate-500 hover:rotate-90 hover:bg-slate-100"
            onClick={onClose}
          >
            <X size={20} />
          </button>
          <SidebarContent
            user={user}
            logout={logout}
            onNavigate={onClose}
            navigation={navigation}
          />
        </aside>
      </div>
    </>
  );
}
