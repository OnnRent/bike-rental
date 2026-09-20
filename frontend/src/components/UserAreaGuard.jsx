import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { getPostLoginPath } from "../utils/roleRouting";

// Wraps every customer-facing route ("/", "/search", "/my-bookings", "/profile",
// etc.) so a shop-owner/admin session that ends up here — stale link, typed
// URL, browser back-button — gets bounced to their own home instead of
// seeing the rider UI. Anonymous visitors and "user"-role sessions pass
// straight through untouched.
export function UserAreaGuard() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((user) => {
        if (user.role !== "user") {
          navigate(getPostLoginPath(user), { replace: true });
        }
      })
      .catch(() => {});
  }, [navigate]);

  return <Outlet />;
}
