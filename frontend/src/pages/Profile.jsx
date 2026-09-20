import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useRequireCompleteProfile } from "../hooks/useRequireCompleteProfile";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/profile-page.css";
import "../styles/my-bookings-page.css";

function formatMemberSince(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}
function formatShortDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}
const BOOKING_STATUS_LABEL = {
  confirmed: "Upcoming",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};
const BOOKING_STATUS_CLASS = {
  confirmed: "pf-recent-badge--confirmed",
  active: "pf-recent-badge--active",
  completed: "pf-recent-badge--completed",
  cancelled: "pf-recent-badge--cancelled",
  expired: "pf-recent-badge--cancelled",
};

export default function Profile() {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailDraft, setEmailDraft] = useState("");
  const [dlDraft, setDlDraft] = useState("");
  const [savingField, setSavingField] = useState(null);

  useRequireCompleteProfile(navigate);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem("accessToken");
        const [me, bookingsRes] = await Promise.all([
          apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } }),
          apiFetch("/bookings?limit=100", { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        setProfile(me);
        setDlDraft(me.dlNumber || "");

        const bookings = (bookingsRes.items || []).filter((b) => b.status !== "hold");
        const completed = bookings.filter((b) => b.status === "completed");
        const kilometers = completed.reduce((sum, b) => sum + (b.return?.kmTraveled || 0), 0);
        const evTrips = completed.filter((b) => b.vehicleSnapshot.category === "E-Bike").length;
        const hubs = new Set(bookings.map((b) => b.shopSnapshot.shopName));
        setStats({ totalBookings: bookings.length, completed: completed.length, kilometers, evTrips, hubCount: hubs.size });
        setRecentBookings([...bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function showToast(message) {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }

  async function saveField(fields, onDone) {
    setSavingField(Object.keys(fields)[0]);
    try {
      const token = localStorage.getItem("accessToken");
      const updated = await apiFetch("/users/me/profile", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(fields),
      });
      setProfile(updated);
      showToast("Profile updated");
      onDone?.();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSavingField(null);
    }
  }

  function startEditName() {
    setNameDraft(profile.name || "");
    setEditingName(true);
  }
  function startEditEmail() {
    setEmailDraft(profile.email || "");
    setEditingEmail(true);
  }

  function confirmLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  }

  if (loading) {
    return (
      <div className="hm-page">
        <SiteHeader activeNav="" />
        <main className="hm-main">
          <div className="pf-container">
            <p style={{ padding: "40px 0", textAlign: "center", color: "#747686" }}>Loading your profile...</p>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="hm-page">
        <SiteHeader activeNav="" />
        <main className="hm-main">
          <div className="pf-container">
            <p style={{ padding: "40px 0", textAlign: "center", color: "#ba1a1a" }}>{error || "Couldn't load your profile."}</p>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="hm-page">
      <SiteHeader activeNav="" />

      <main className="hm-main">
        <div className="pf-container">
          <nav className="pf-breadcrumb">
            <Link to="/">ONNRENT Home</Link>
            <Icon name="chevronRight" size={14} />
            <span className="pf-breadcrumb__current">Rider Profile</span>
            <Icon name="chevronRight" size={14} />
            <span>Account &amp; KYC</span>
          </nav>

          <div className="pf-title-row">
            <h1>Account &amp; Profile</h1>
            <span className={profile.dlVerified ? "pf-shield-badge" : "pf-shield-badge pf-shield-badge--pending"}>
              <Icon name={profile.dlVerified ? "verifiedUser" : "alert"} size={15} />
              {profile.dlVerified ? "DL Verified" : "KYC Pending"}
            </span>
          </div>

          <div className="pf-grid">
            <div className="pf-col">
              <div className="pf-card">
                <div className="pf-identity-head">
                  <div className="pf-avatar">
                    <Icon name="user" size={32} />
                    {profile.dlVerified && (
                      <span className="pf-avatar__badge" title="Driving licence verified">
                        <Icon name="check" size={14} color="#FFFFFF" />
                      </span>
                    )}
                  </div>
                  <div className="pf-identity-body">
                    <div className="pf-identity-name-row">
                      {editingName ? (
                        <div className="pf-inline-edit">
                          <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="Your name" autoFocus />
                          <button type="button" disabled={savingField === "name"} onClick={() => saveField({ name: nameDraft }, () => setEditingName(false))}>
                            <Icon name="check" size={14} color="#004C1D" />
                          </button>
                          <button type="button" onClick={() => setEditingName(false)}>
                            <Icon name="close" size={14} color="#747686" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <h2>{profile.name || "Add your name"}</h2>
                          <button className="pf-edit-icon-btn" type="button" onClick={startEditName} title="Edit name">
                            <Icon name="pencil" size={14} color="#0034A8" />
                          </button>
                        </>
                      )}
                    </div>
                    <p className="pf-identity-sub">{profile.createdAt ? `Member since ${formatMemberSince(profile.createdAt)}` : ""}</p>
                    {stats?.completed > 0 && (
                      <div className="pf-identity-stat">
                        <Icon name="star" size={15} color="#3F58B2" />
                        {stats.completed} ride{stats.completed === 1 ? "" : "s"} completed
                      </div>
                    )}
                  </div>
                </div>

                <div className="pf-contact-strip">
                  <div className="pf-contact-row">
                    <div className="pf-contact-row__left">
                      <div className="pf-contact-row__icon">
                        <Icon name="phone" size={16} />
                      </div>
                      <div>
                        <span className="pf-contact-row__label">Primary Mobile</span>
                        <span className="pf-contact-row__value">+91 {profile.phone}</span>
                      </div>
                    </div>
                    <button className="pf-contact-row__change" type="button" disabled title="Contact number change coming soon">
                      Change
                    </button>
                  </div>
                  <div className="pf-contact-row">
                    <div className="pf-contact-row__left">
                      <div className="pf-contact-row__icon">
                        <Icon name="mail" size={16} />
                      </div>
                      {editingEmail ? (
                        <div className="pf-inline-edit">
                          <input type="email" value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} placeholder="you@example.com" autoFocus />
                          <button type="button" disabled={savingField === "email"} onClick={() => saveField({ email: emailDraft }, () => setEditingEmail(false))}>
                            <Icon name="check" size={14} color="#004C1D" />
                          </button>
                          <button type="button" onClick={() => setEditingEmail(false)}>
                            <Icon name="close" size={14} color="#747686" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <span className="pf-contact-row__label">Registered Email</span>
                          <span className="pf-contact-row__value">{profile.email || "Not added"}</span>
                        </div>
                      )}
                    </div>
                    {!editingEmail && (
                      <button className="pf-contact-row__change" type="button" onClick={startEditEmail}>
                        {profile.email ? "Change" : "Add"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pf-card">
                <div className="pf-kyc-head">
                  <div className="pf-kyc-head__left">
                    <div className="pf-kyc-icon">
                      <Icon name={profile.dlVerified ? "verifiedUser" : "alert"} size={20} />
                    </div>
                    <div>
                      <h3>Identity Verification</h3>
                      <span>{profile.dlVerified ? "Driving licence verified" : "Pending documentation"}</span>
                    </div>
                  </div>
                  <span className={profile.dlVerified ? "pf-kyc-status-pill pf-kyc-status-pill--verified" : "pf-kyc-status-pill"}>
                    <Icon name={profile.dlVerified ? "checkCircle" : "ban"} size={12} />
                    {profile.dlVerified ? "Verified" : "Not Verified"}
                  </span>
                </div>

                {!profile.dlVerified && (
                  <div className="pf-kyc-warning">
                    <span className="pf-kyc-warning__title">
                      <Icon name="alert" size={16} />
                      Rental Clearance Pending
                    </span>
                    <p>Indian motor vehicle regulations require a verified Driving Licence (MCWG) prior to vehicle release.</p>
                  </div>
                )}

                <div className="pf-kyc-cta">
                  <div className="pf-dl-field">
                    <label htmlFor="dlNumber">Driving Licence Number</label>
                    <div className="pf-dl-field__row">
                      <input id="dlNumber" value={dlDraft} onChange={(e) => setDlDraft(e.target.value)} placeholder="e.g. MH12 20230012345" />
                      <button
                        type="button"
                        disabled={savingField === "dlNumber" || dlDraft === (profile.dlNumber || "")}
                        onClick={() => saveField({ dlNumber: dlDraft })}
                      >
                        {savingField === "dlNumber" ? "Saving..." : "Save"}
                      </button>
                    </div>
                  </div>

                  <div className="pf-kyc-cta__head">
                    <div className="pf-kyc-cta__icon">DL</div>
                    <div>
                      <div className="pf-kyc-cta__title">Verify with DigiLocker</div>
                      <p className="pf-kyc-cta__desc">Fast, secure paperless verification directly via UIDAI &amp; Parivahan Sewa.</p>
                    </div>
                  </div>
                  <button className="pf-kyc-btn" type="button" disabled>
                    <Icon name="lock" size={16} color="#FFFFFF" />
                    Verify with DigiLocker
                  </button>
                  <span className="pf-kyc-coming-soon">DigiLocker integration coming soon</span>
                  <div className="pf-kyc-alt">
                    For now, identity is verified <strong>physically at the shop during pickup</strong>.
                  </div>
                </div>
              </div>

              <div className="pf-card pf-danger-card">
                <div className="pf-danger-left">
                  <Icon name="logout" size={20} color="#747686" />
                  <div>
                    <div className="pf-danger-title">End Rider Session</div>
                    <span className="pf-danger-sub">Log out on this browser securely</span>
                  </div>
                </div>
                <button className="pf-logout-btn" type="button" onClick={() => setShowLogoutModal(true)}>
                  <Icon name="logout" size={16} color="#BA1A1A" />
                  Log out
                </button>
              </div>
            </div>

            <div className="pf-col">
              <div className="pf-card">
                <h3 className="pf-stats-title">Ride Statistics</h3>
                <div className="pf-stats-grid">
                  <div className="pf-stat-cell">
                    <span className="pf-stat-cell__head">
                      <Icon name="twoWheeler" size={15} />
                      Total Bookings
                    </span>
                    <span className="pf-stat-cell__value">{stats.totalBookings}</span>
                    <span className="pf-stat-cell__sub">{stats.completed} completed</span>
                  </div>
                  <div className="pf-stat-cell">
                    <span className="pf-stat-cell__head">
                      <Icon name="gauge" size={15} />
                      Kilometers
                    </span>
                    <span className="pf-stat-cell__value">
                      {stats.kilometers.toLocaleString("en-IN")} <span>km</span>
                    </span>
                    <span className="pf-stat-cell__sub">Across {stats.hubCount} Hub{stats.hubCount === 1 ? "" : "s"}</span>
                  </div>
                  <div className="pf-stat-cell">
                    <span className="pf-stat-cell__head">
                      <Icon name="eco" size={15} />
                      EV Trips
                    </span>
                    <span className="pf-stat-cell__value">{stats.evTrips}</span>
                    <span className="pf-stat-cell__sub">Electric two-wheeler rides</span>
                  </div>
                </div>
              </div>

              <div className="pf-card">
                <div className="pf-recent-head">
                  <h3 className="pf-stats-title">Recent Bookings</h3>
                  <button className="pf-recent-viewall" type="button" onClick={() => navigate("/my-bookings")}>
                    View All
                    <Icon name="arrowRight" size={13} color="#0034A8" />
                  </button>
                </div>
                {recentBookings.length === 0 ? (
                  <p className="pf-recent-empty">
                    You haven't made a booking yet.{" "}
                    <button type="button" onClick={() => navigate("/")}>
                      Explore vehicles
                    </button>
                  </p>
                ) : (
                  <div className="pf-recent-list">
                    {recentBookings.map((b) => (
                      <button className="pf-recent-item" key={b._id} type="button" onClick={() => navigate("/my-bookings")}>
                        <div className="pf-recent-item__icon">
                          <Icon name="twoWheeler" size={18} color="#869efd" />
                        </div>
                        <div className="pf-recent-item__body">
                          <span className="pf-recent-item__name">{b.vehicleSnapshot.name}</span>
                          <span className="pf-recent-item__meta">
                            {b.shopSnapshot.shopName} · {formatShortDate(b.pickupAt)}
                          </span>
                        </div>
                        <span className={`pf-recent-badge ${BOOKING_STATUS_CLASS[b.status] || ""}`}>{BOOKING_STATUS_LABEL[b.status] || b.status}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mb-side-card">
                <span className="mb-side-card__title">Need Help?</span>
                <p className="mb-help-desc">Our support desk is available 24x7 for pickup, return or payment issues on any booking.</p>
                <div className="mb-help-actions">
                  <a href="tel:+919634396799">
                    <Icon name="phone" size={14} color="#141B2B" />
                    Call
                  </a>
                  <a href="https://api.whatsapp.com/send?phone=919634396799&text=Hi%2C%20I%20need%20help%20with%20my%20ONNRENT%20booking." target="_blank" rel="noopener noreferrer">
                    <Icon name="chat" size={14} color="#FFFFFF" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />

      <div className={toast ? "mb-toast mb-toast--visible" : "mb-toast"}>
        <Icon name="checkCircle" size={16} color="#7FFC97" />
        <span>{toast}</span>
      </div>

      {showLogoutModal && (
        <div className="pf-modal-overlay" onClick={() => setShowLogoutModal(false)}>
          <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pf-modal-head">
              <div className="pf-modal-icon">
                <Icon name="logout" size={24} />
              </div>
              <div>
                <h4>Sign out of ONNRENT?</h4>
                <span>Active booking tokens and key handshakes will be preserved safely.</span>
              </div>
            </div>
            <div className="pf-modal-note">
              <Icon name="lock" size={16} color="#0034A8" />
              Your profile and booking history remain saved for your next visit.
            </div>
            <div className="pf-modal-actions">
              <button className="pf-modal-cancel" type="button" onClick={() => setShowLogoutModal(false)}>
                Cancel
              </button>
              <button className="pf-modal-confirm" type="button" onClick={confirmLogout}>
                <Icon name="logout" size={16} color="#FFFFFF" />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
