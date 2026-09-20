import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "../components/Icon";
import { getPostLoginPath } from "../utils/roleRouting";
import "../styles/shop-layout.css";

const NAV_ITEMS = [
  { path: "/shop/bookings", label: "Bookings", icon: "calendar" },
  { path: "/shop/fleet", label: "Fleet", icon: "twoWheeler" },
  { path: "/shop/analytics", label: "Analytics", icon: "insights" },
];

export default function ShopLayout() {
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
        // This panel is shop-owner-only — a rider or admin account ending up
        // here (stale link, typed URL) gets bounced to their own home.
        if (user.role !== "shop_owner") {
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
    <div className="shop-shell">
      {sidebarOpen && <div className="shop-sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`shop-sidebar ${sidebarOpen ? "shop-sidebar--open" : ""}`}>
        <div>
          <div className="shop-sidebar__brand">
            <div className="shop-sidebar__brand-icon">
              <Icon name="twoWheeler" size={18} color="#FFFFFF" />
            </div>
            <div className="shop-sidebar__brand-text">
              <span className="shop-sidebar__logo">ONNRENT</span>
              <span className="shop-sidebar__role">Partner Hub</span>
            </div>
          </div>

          <nav className="shop-sidebar__nav">
            {NAV_ITEMS.map((item) =>
              item.locked ? (
                <div key={item.path} className="shop-sidebar__link shop-sidebar__link--locked" title="Locked for now">
                  <Icon name={item.icon} size={18} />
                  {item.label}
                  <Icon name="lock" size={14} className="shop-sidebar__lock-icon" />
                </div>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `shop-sidebar__link ${isActive ? "shop-sidebar__link--active" : ""}`}
                >
                  <Icon name={item.icon} size={18} />
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>
        </div>

        <div className="shop-sidebar__footer">
          <div className="shop-sidebar__status">
            <span className="shop-sidebar__status-left">
              <span className="shop-sidebar__status-dot" />
              Hub Online
            </span>
            <span className="shop-sidebar__version">v1.4.2</span>
          </div>
          <button className="shop-sidebar__logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="shop-content-area">
        <header className="shop-topbar">
          <button className="shop-topbar__menu-btn" aria-label="Toggle menu" onClick={() => setSidebarOpen((o) => !o)}>
            <Icon name="menu" size={20} />
          </button>

          <div className="shop-topbar__shop-pill">
            <Icon name="storefront" size={16} color="#0034A8" />
            <span>
              {profile?.shopId ? `${profile.shopId.shopName} - ${profile.shopId.city}` : profile ? "No shop assigned" : "..."}
            </span>
            <Icon name="expandMore" size={16} color="#747686" />
          </div>

          <div className="shop-topbar__right">
            <button className="shop-topbar__bell" aria-label="Notifications">
              <Icon name="bell" size={18} />
              <span className="shop-topbar__bell-dot" />
            </button>
            <div className="shop-topbar__divider" />
            <div className="shop-topbar__user">
              <div className="shop-topbar__user-text">
                <div className="shop-topbar__user-name">{profile?.name || profile?.phone || "..."}</div>
                <div className="shop-topbar__user-role">Owner / Admin</div>
              </div>
              <div className="shop-topbar__avatar">
                <Icon name="user" size={16} color="#FFFFFF" />
              </div>
            </div>
          </div>
        </header>

        <main className="shop-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
