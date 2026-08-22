export function isAdminRole(role?: string) {
  return role === "admin" || role === "super_admin";
}
