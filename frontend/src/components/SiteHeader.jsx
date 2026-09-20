import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "./Icon";
import { AuthRequiredModal } from "./AuthRequiredModal";

const NAV_LINKS = [
  { label: "Explore Vehicles", path: "/" },
  { label: "My Bookings", path: "/my-bookings", protected: true },
  { label: "How it Works", path: "/how-it-works" },
  { label: "Support", path: "/support" },
];

export function SiteHeader({ activeNav = "Explore Vehicles" }) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const isLoggedIn = Boolean(localStorage.getItem("accessToken"));

  // No shared/global profile state in this app yet, so each mount fetches
  // its own copy — same pattern Profile.jsx and MyBookings.jsx already use.
  useEffect(() => {
    if (!isLoggedIn) return;
    const token = localStorage.getItem("accessToken");
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((me) => setUserName(me.name || me.phone || "Rider"))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  function go(path, requiresAuth) {
    setMobileOpen(false);
    if (!path) return;
    if (requiresAuth && !isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    navigate(path);
  }

  function handleLogout() {
    setMobileOpen(false);
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  }

  return (
    <>
      <header className="hm-header">
        <div className="hm-header__inner">
          <button className="hm-hamburger" type="button" onClick={() => setMobileOpen((o) => !o)} aria-label="Open menu">
            <Icon name="menu" size={22} />
          </button>

          <div className="hm-header__left">
            <button className="hm-brand" type="button" onClick={() => go("/")}>
              <div className="hm-brand__icon">
                <Icon name="twoWheeler" size={20} color="#FFFFFF" />
              </div>
              <span className="hm-brand__name">ONNRENT</span>
            </button>
          </div>

          <nav className="hm-nav">
            {NAV_LINKS.map((link) =>
              link.path ? (
                <button
                  key={link.label}
                  type="button"
                  className={link.label === activeNav ? "hm-nav__link hm-nav__link--active hm-nav__link--btn" : "hm-nav__link hm-nav__link--btn"}
                  onClick={() => go(link.path, link.protected)}
                >
                  {link.label}
                </button>
              ) : (
                <span key={link.label} className={link.label === activeNav ? "hm-nav__link hm-nav__link--active" : "hm-nav__link"}>
                  {link.label}
                </span>
              ),
            )}
          </nav>

          <div className="hm-header__right">
            <a className="hm-help-link" href="tel:+919634396799">
              <Icon name="phone" size={16} color="#BA1A1A" />
              24x7 Help
            </a>
            {isLoggedIn ? (
              <button className="hm-profile-chip" type="button" onClick={() => go("/profile")}>
                <div className="hm-profile-chip__avatar">
                  <Icon name="user" size={16} color="#FFFFFF" />
                </div>
                {userName && <span className="hm-profile-chip__name">{userName}</span>}
              </button>
            ) : (
              <button className="hm-login-btn" type="button" onClick={() => go("/login")}>
                Log in
              </button>
            )}
          </div>
        </div>
      </header>

      {mobileOpen && <div className="hm-mobile-overlay" onClick={() => setMobileOpen(false)} />}

      <aside className={mobileOpen ? "hm-mobile-drawer hm-mobile-drawer--open" : "hm-mobile-drawer"}>
        <div className="hm-mobile-drawer__brand">
          <div className="hm-brand__icon">
            <Icon name="twoWheeler" size={18} color="#FFFFFF" />
          </div>
          <span className="hm-mobile-drawer__brand-name">ONNRENT</span>
        </div>

        <nav className="hm-mobile-drawer__nav">
          {NAV_LINKS.map((link) =>
            link.path ? (
              <button
                key={link.label}
                type="button"
                className={link.label === activeNav ? "hm-mobile-drawer__link hm-mobile-drawer__link--active" : "hm-mobile-drawer__link"}
                onClick={() => go(link.path, link.protected)}
              >
                {link.label}
              </button>
            ) : (
              <span key={link.label} className="hm-mobile-drawer__link hm-mobile-drawer__link--muted">
                {link.label}
              </span>
            ),
          )}
          <a className="hm-mobile-drawer__link" href="tel:+919634396799">
            <Icon name="phone" size={15} color="#BA1A1A" />
            24x7 Help
          </a>
        </nav>

        <div className="hm-mobile-drawer__footer">
          {isLoggedIn ? (
            <button className="hm-mobile-drawer__logout" onClick={handleLogout}>
              Logout
            </button>
          ) : (
            <button className="hm-mobile-drawer__login" onClick={() => go("/login")}>
              Log in
            </button>
          )}
        </div>
      </aside>

      <AuthRequiredModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} desc="Log in to view and manage your bookings." />
    </>
  );
}
