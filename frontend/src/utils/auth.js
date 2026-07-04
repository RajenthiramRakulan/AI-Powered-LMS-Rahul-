export const DASHBOARD_PATHS = {
  super_admin: "/super-admin/dashboard",
  admin: "/admin/dashboard",
  teacher: "/teacher/dashboard",
  student: "/student/dashboard",
};

export function dashboardPathFor(role) {
  return DASHBOARD_PATHS[role] || "/login";
}
