// Shared definition of "done onboarding" for the "user" role — a rider
// created before the password field existed has name but not hasPassword,
// so this correctly treats them as incomplete too, not just brand-new
// accounts. DL verification status isn't used here yet, handled later.
export function isProfileComplete(user) {
  return Boolean(user?.name) && Boolean(user?.hasPassword);
}

export function getPostLoginPath(user) {
  if (!user) return "/login";
  if (user.role === "shop_owner") return "/shop/home";
  if (user.role === "admin") return "/admin/locations";
  return isProfileComplete(user) ? "/" : "/complete-profile";
}
