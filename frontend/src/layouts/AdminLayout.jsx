import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "../components/Icon";
import { getPostLoginPath } from "../utils/roleRouting";
import "../styles/admin-layout.css";

const NAV_ITEMS = [
  { path: "/admin/locations", label: "Locations", icon: "pinDrop" },
  { path: "/admin/shop-owners", label: "Shop Owners", icon: "badge" },
  { path: "/admin/vehicles", label: "Vehicles", icon: "twoWheeler" },
  { path: "/admin/analytics", label: "Analytics", icon: "insights", locked: true },
];

const ROLE_LABELS = {
  admin: "Super Admin",
  shop_owner: "Shop Owner",
  user: "User",
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((user) => {
        // This console is admin-only — a rider or shop owner account ending
        // up here (stale link, typed URL) gets bounced to their own home.
        if (user.role !== "admin") {
          navigate(getPostLoginPath(user), { replace: true });
          return;
        }
        setProfile(user);
      })
      .catch(() => {});
  }, [navigate]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  }

  return (
    <div className="admin-shell">
      {sidebarOpen && <div className="admin-sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`admin-sidebar ${sidebarOpen ? "admin-sidebar--open" : ""}`}>
        <div>
          <div className="admin-sidebar__brand">
            <div className="admin-sidebar__brand-row">
              <span className="admin-sidebar__logo">ONNRENT</span>
              <span className="admin-sidebar__role">Super Admin</span>
            </div>
            <span className="admin-sidebar__badge">HQ / Super Admin</span>
          </div>

          <nav className="admin-sidebar__nav">
            {NAV_ITEMS.map((item) =>
              item.locked ? (
                <div key={item.path} className="admin-sidebar__link admin-sidebar__link--locked" title="Locked for now">
                  <Icon name={item.icon} size={18} />
                  {item.label}
                  <Icon name="lock" size={14} className="admin-sidebar__lock-icon" />
                </div>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `admin-sidebar__link ${isActive ? "admin-sidebar__link--active" : ""}`}
                >
                  <Icon name={item.icon} size={18} />
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>
        </div>

        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__version">
            <span>v2.4 Marketplace HQ</span>
            <Icon name="shield" size={14} color="#747686" />
          </div>
          <button className="admin-sidebar__logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="admin-content-area">
        <header className="admin-topbar">
          <button className="admin-topbar__menu-btn" aria-label="Toggle menu" onClick={() => setSidebarOpen((o) => !o)}>
            <Icon name="menu" size={20} />
          </button>

          <div className="admin-topbar__right">
            <span className="admin-topbar__status">
              <span className="admin-topbar__status-dot" />
              All Systems Operational
            </span>
            <div className="admin-topbar__divider" />
            <div className="admin-topbar__user">
              <div className="admin-topbar__user-text">
                <div className="admin-topbar__user-name">{profile?.name || profile?.phone || "..."}</div>
                <div className="admin-topbar__user-role">{ROLE_LABELS[profile?.role] || "..."}</div>
              </div>
              <div className="admin-topbar__avatar">
                <Icon name="user" size={16} color="#FFFFFF" />
              </div>
            </div>
          </div>
        </header>

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
