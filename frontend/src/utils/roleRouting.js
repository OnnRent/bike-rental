export function getPostLoginPath(user) {
  if (!user) return "/login";
  if (user.role === "shop_owner") return "/shop/home";
  if (user.role === "admin") return "/admin/locations";
  // Regular users: profile-completion gate for now is "has a name" — DL
  // verification status isn't used here yet, that's handled later.
  return user.name ? "/" : "/complete-profile";
}
