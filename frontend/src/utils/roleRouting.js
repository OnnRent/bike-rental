export function getPostLoginPath(user) {
  if (!user) return "/login";
  if (user.role === "shop_owner") return "/shop/home";
  if (user.role === "admin") return "/admin/locations";
  // Regular users: profile isn't complete until both a name AND a password
  // are set — DL verification status isn't used here yet, that's handled
  // later.
  return user.name && user.hasPassword ? "/" : "/complete-profile";
}
