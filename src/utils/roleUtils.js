export const isAdminUser = (user) => {
  if (!user) return false;

  const roles = user.roles || [];

  return (
    user.role === "ADMIN" ||
    user.role === "ROLE_ADMIN" ||
    roles.includes("ADMIN") ||
    roles.includes("ROLE_ADMIN") ||
    user.isAdmin === true
  );
};