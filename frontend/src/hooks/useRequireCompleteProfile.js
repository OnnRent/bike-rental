import { useEffect } from "react";
import { apiFetch } from "../services/api";

// Drop-in replacement for the old per-page "redirect to /login if no token"
// effect. Also bounces a signed-in rider with no name on file to
// /complete-profile — onboarding is compulsory, so no protected page should
// render for an account that hasn't finished it yet. Shop owners/admins never
// hit the profile-completeness check.
export function useRequireCompleteProfile(navigate) {
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((me) => {
        if (me.role === "user" && !me.name) {
          navigate("/complete-profile");
        }
      })
      .catch(() => {});
  }, [navigate]);
}
