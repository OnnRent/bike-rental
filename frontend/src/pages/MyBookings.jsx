import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, apiDownload } from "../services/api";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/my-bookings-page.css";

const TABS = [
  { key: "all", label: "All Bookings" },
  { key: "upcoming", label: "Upcoming" },
  { key: "active", label: "Current / Active" },
  { key: "past", label: "Past" },
];

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function bookingRef(booking) {
  return booking._id.slice(-6).toUpperCase();
}
function defaultPickupISO() {
  const d = new Date();
  d.setMinutes(Math.ceil(d.getMinutes() / 30) * 30, 0, 0);
  return d.toISOString();
}
function defaultReturnISO(pickupIso) {
  const d = new Date(pickupIso);
  d.setDate(d.getDate() + 2);
  return d.toISOString();
}

export default function MyBookings() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  const [bookings, setBookings] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionBookingId, setActionBookingId] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

  async function loadBookings() {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("accessToken");
      const [bookingsRes, profileRes] = await Promise.all([
        apiFetch("/bookings?limit=50", { headers: { Authorization: `Bearer ${token}` } }),
        apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setBookings((bookingsRes.items || []).filter((b) => b.status !== "hold"));
      setProfile(profileRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function showToast(message) {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }

  function copyText(text, message) {
    navigator.clipboard
      ?.writeText(text)
      .then(() => showToast(message))
      .catch(() => showToast("Couldn't copy — clipboard access blocked"));
  }

  async function handleCancel(booking) {
    if (!window.confirm(`Cancel booking #${bookingRef(booking)} for ${booking.vehicleSnapshot.name}?`)) return;
    setActionBookingId(booking._id);
    try {
      const token = localStorage.getItem("accessToken");
      const updated = await apiFetch(`/bookings/${booking._id}/cancel`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      showToast(
        ["refund_pending", "refunded"].includes(updated.payment?.status)
          ? `Booking #${bookingRef(booking)} cancelled — refund initiated to your original payment method`
          : `Booking #${bookingRef(booking)} cancelled`,
      );
      await loadBookings();
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionBookingId(null);
    }
  }

  async function handleDownloadInvoice(booking) {
    setActionBookingId(booking._id);
    try {
      const token = localStorage.getItem("accessToken");
      await apiDownload(`/bookings/${booking._id}/invoice`, `ONNRENT-Booking-${bookingRef(booking)}.pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      showToast(err.message);
    } finally {
      setActionBookingId(null);
    }
  }

  function bookAgain(booking) {
    const pickupAt = defaultPickupISO();
    const returnAt = defaultReturnISO(pickupAt);
    navigate("/search", { state: { location: `${booking.shopSnapshot.city}, ${booking.shopSnapshot.state}`, pickupAt, returnAt } });
  }

  const q = search.trim().toLowerCase();
  function matches(b) {
    if (!q) return true;
    return `${b.vehicleSnapshot.name} ${b.vehicleSnapshot.plate || ""} ${b.shopSnapshot.shopName} ${bookingRef(b)}`.toLowerCase().includes(q);
  }

  const filtered = bookings.filter(matches);
  const activeList = filtered.filter((b) => b.status === "active").sort((a, b) => new Date(a.returnAt) - new Date(b.returnAt));
  const upcomingList = filtered.filter((b) => b.status === "confirmed").sort((a, b) => new Date(a.pickupAt) - new Date(b.pickupAt));
  const pastList = filtered
    .filter((b) => ["completed", "cancelled", "expired"].includes(b.status))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  const counts = useMemo(
    () => ({
      all: bookings.length,
      upcoming: bookings.filter((b) => b.status === "confirmed").length,
      active: bookings.filter((b) => b.status === "active").length,
      past: bookings.filter((b) => ["completed", "cancelled", "expired"].includes(b.status)).length,
    }),
    [bookings],
  );

  const showActiveSection = (tab === "all" || tab === "active") && activeList.length > 0;
  const showUpcomingSection = (tab === "all" || tab === "upcoming") && upcomingList.length > 0;
  const showPastSection = (tab === "all" || tab === "past") && pastList.length > 0;
  const noResults = !loading && !error && !showActiveSection && !showUpcomingSection && !showPastSection;

  return (
    <div className="hm-page">
      <SiteHeader activeNav="My Bookings" />

      <main className="hm-main">
        <section className="mb-hero">
          <div className="mb-hero__inner">
            <div className="mb-hero__top">
              <div>
                <span className="mb-hero__eyebrow">
                  <Icon name="verifiedUser" size={15} />
                  Rider Activity Center
                </span>
                <h1 className="mb-hero__title">My Bookings</h1>
                <p className="mb-hero__sub">Track and manage your upcoming, current and past two-wheeler reservations. Inspect pickup OTPs and return summaries.</p>
              </div>
              <div className="mb-stats-box">
                <div className="mb-stat">
                  <span className="mb-stat__label">Total Trips</span>
                  <span className="mb-stat__value">{counts.all} Rides</span>
                </div>
                <div className="mb-stat-divider" />
                <div className="mb-stat">
                  <span className="mb-stat__label">Currently Active</span>
                  <span className="mb-stat__value mb-stat__value--good">{counts.active} Live</span>
                </div>
              </div>
            </div>

            <div className="mb-toolbar">
              <div className="mb-tabs">
                {TABS.map((t) => (
                  <button key={t.key} type="button" className={t.key === tab ? "mb-tab mb-tab--active" : "mb-tab"} onClick={() => setTab(t.key)}>
                    <span>{t.label}</span>
                    <span className={t.key === "active" && counts.active > 0 ? "mb-tab__count mb-tab__count--live" : "mb-tab__count"}>{counts[t.key]}</span>
                  </button>
                ))}
              </div>
              <div className="mb-toolbar__right">
                <div className="mb-search-wrap">
                  <Icon name="search" size={15} />
                  <input placeholder="Search by vehicle, shop or order ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mb-content">
          {loading ? (
            <div className="mb-empty">Loading your bookings...</div>
          ) : error ? (
            <div className="mb-empty">{error}</div>
          ) : noResults ? (
            <div className="mb-empty">{bookings.length === 0 ? "You haven't made any bookings yet." : "No bookings match your search."}</div>
          ) : (
            <div className="mb-list">
              {showActiveSection &&
                activeList.map((b) => (
                  <ActiveCard
                    key={b._id}
                    booking={b}
                    busy={actionBookingId === b._id}
                    onCopyOrder={() => copyText(bookingRef(b), `Order reference copied: #${bookingRef(b)}`)}
                    onDownloadInvoice={() => handleDownloadInvoice(b)}
                  />
                ))}
              {showUpcomingSection &&
                upcomingList.map((b) => (
                  <UpcomingCard
                    key={b._id}
                    booking={b}
                    busy={actionBookingId === b._id}
                    onCopyOtp={() => copyText(b.pickupOtp || "", `Pickup OTP ${b.pickupOtp} copied to clipboard`)}
                    onCancel={() => handleCancel(b)}
                    onDownloadInvoice={() => handleDownloadInvoice(b)}
                  />
                ))}
              {showPastSection &&
                pastList.map((b) => (
                  <PastCard
                    key={b._id}
                    booking={b}
                    busy={actionBookingId === b._id}
                    onInvoice={() => handleDownloadInvoice(b)}
                    onBookAgain={() => bookAgain(b)}
                  />
                ))}
            </div>
          )}

          <div className="mb-side">
            <div className="mb-side-card">
              <span className="mb-side-card__title">Rider Snapshot</span>
              <div className="mb-rider-row">
                <div className="mb-rider-avatar">
                  <Icon name="user" size={20} />
                </div>
                <div>
                  <div className="mb-rider-name">{profile?.name || profile?.phone || "Rider"}</div>
                  <span className="mb-rider-tier">{counts.all} Ride{counts.all === 1 ? "" : "s"}</span>
                </div>
              </div>
              <button className="mb-side-link" type="button" onClick={() => navigate("/profile")}>
                View Profile
                <Icon name="arrowRight" size={14} color="#0034A8" />
              </button>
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

            <div className="mb-promo-card">
              <span className="mb-promo-card__title">Ready for your next ride?</span>
              <p className="mb-promo-card__desc">Browse scooters, bikes &amp; EVs available right now.</p>
              <button className="mb-promo-card__btn" type="button" onClick={() => navigate("/")}>
                Explore Vehicles
                <Icon name="arrowRight" size={14} color="#0034A8" />
              </button>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />

      <div className={toast ? "mb-toast mb-toast--visible" : "mb-toast"}>
        <Icon name="checkCircle" size={16} color="#7FFC97" />
        <span>{toast}</span>
      </div>
    </div>
  );
}

function ActiveCard({ booking: b, busy, onCopyOrder, onDownloadInvoice }) {
  return (
    <div className="mb-card mb-card--active">
      <div className="mb-card__head">
        <div className="mb-card__head-left">
          <span className="mb-status-badge mb-status-badge--active">
            <span className="mb-status-badge__dot" />
            Active Trip In-Progress
          </span>
          <button className="mb-order-id-btn" type="button" onClick={onCopyOrder}>
            Order #{bookingRef(b)}
          </button>
        </div>
      </div>

      <div className="mb-vehicle-row">
        <div className="mb-vehicle-media">
          {b.vehicleSnapshot.image ? (
            <img src={b.vehicleSnapshot.image} alt={b.vehicleSnapshot.name} className="mb-vehicle-media__img" />
          ) : (
            <Icon name="twoWheeler" size={36} color="#869efd" />
          )}
          <span className="mb-vehicle-media__tag">{b.vehicleSnapshot.transmission || b.vehicleSnapshot.category}</span>
        </div>
        <div className="mb-vehicle-body">
          <div className="mb-vehicle-name-row">
            <span className="mb-vehicle-name">{b.vehicleSnapshot.name}</span>
            <span className="mb-vehicle-price">
              ₹{b.pricing.dailyRate}
              <span>/day</span>
            </span>
          </div>
          <div className="mb-vehicle-meta">
            <strong>{b.vehicleSnapshot.plate || "Plate assigned"}</strong>
            <span>·</span>
            <span>{b.shopSnapshot.shopName}</span>
          </div>
          <div className="mb-telemetry-grid">
            <div className="mb-telemetry-cell">
              <div className="mb-telemetry-cell__head">
                <span>Start Odo</span>
                <Icon name="gauge" size={13} color="#747686" />
              </div>
              <div className="mb-telemetry-cell__value">{b.pickup?.odometerIn != null ? `${b.pickup.odometerIn.toLocaleString("en-IN")} km` : "—"}</div>
            </div>
            <div className="mb-telemetry-cell">
              <div className="mb-telemetry-cell__head">
                <span>Fuel at Pickup</span>
                <Icon name="batteryCharging" size={13} color="#004C1D" />
              </div>
              <div className="mb-telemetry-cell__value mb-telemetry-cell__value--good">
                {b.pickup?.fuelInPercent != null ? `${b.pickup.fuelInPercent}%` : "—"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-trip-times">
        <div className="mb-trip-time">
          <div className="mb-trip-time__icon">
            <Icon name="playCircle" size={16} />
          </div>
          <div>
            <span className="mb-trip-time__label">Started</span>
            <div className="mb-trip-time__value">{formatDateTime(b.pickup?.completedAt)}</div>
          </div>
        </div>
        <div className="mb-trip-time">
          <div className="mb-trip-time__icon">
            <Icon name="clock" size={16} />
          </div>
          <div>
            <span className="mb-trip-time__label">Due Return</span>
            <div className="mb-trip-time__value">{formatDateTime(b.returnAt)}</div>
          </div>
        </div>
      </div>

      <div className="mb-card__footer">
        <div className="mb-footer-note">
          <Icon name="shield" size={15} color="#004C1D" />
          Deposit ₹{b.pricing.deposit.toLocaleString("en-IN")} refunded within 2 hrs of return
        </div>
        <div className="mb-footer-actions">
          <button className="mb-btn-primary" type="button" disabled={busy} onClick={onDownloadInvoice}>
            {busy ? "Downloading..." : "Download Invoice"}
          </button>
        </div>
      </div>
    </div>
  );
}

function UpcomingCard({ booking: b, busy, onCopyOtp, onCancel, onDownloadInvoice }) {
  return (
    <div className="mb-card">
      <div className="mb-card__head">
        <div className="mb-card__head-left">
          <span className="mb-status-badge mb-status-badge--confirmed">Confirmed &amp; Secured</span>
          <span className="mb-order-id">Order #{bookingRef(b)}</span>
        </div>
        <span className="mb-tag-good">
          <Icon name="shield" size={14} />₹{b.pricing.deposit.toLocaleString("en-IN")} Deposit
        </span>
      </div>

      <div className="mb-vehicle-row">
        <div className="mb-vehicle-media">
          {b.vehicleSnapshot.image ? (
            <img src={b.vehicleSnapshot.image} alt={b.vehicleSnapshot.name} className="mb-vehicle-media__img" />
          ) : (
            <Icon name="twoWheeler" size={36} color="#869efd" />
          )}
          <span className="mb-vehicle-media__tag">{b.vehicleSnapshot.transmission || b.vehicleSnapshot.category}</span>
        </div>
        <div className="mb-vehicle-body">
          <div className="mb-vehicle-name-row">
            <span className="mb-vehicle-name">{b.vehicleSnapshot.name}</span>
            <span className="mb-vehicle-price">
              ₹{b.pricing.estimatedAmount.toLocaleString("en-IN")}
              <span className="mb-vehicle-price-sub">{b.payment.status === "paid" ? "Fully Paid" : "Pay at Pickup"}</span>
            </span>
          </div>
          <div className="mb-vehicle-meta">
            <strong>{b.vehicleSnapshot.plate || "Assigned at pickup"}</strong>
            <span>·</span>
            <span>{b.shopSnapshot.shopName}</span>
          </div>
          <div className="mb-schedule-row">
            <div className="mb-schedule-point">
              <Icon name="key" size={15} color="#0034A8" />
              <div>
                <span className="mb-schedule-point__label">Pickup</span>
                <span className="mb-schedule-point__value">{formatDateTime(b.pickupAt)}</span>
              </div>
            </div>
            <div className="mb-schedule-sep" />
            <div className="mb-schedule-point">
              <Icon name="assignmentReturn" size={15} color="#0034A8" />
              <div>
                <span className="mb-schedule-point__label">Drop-off</span>
                <span className="mb-schedule-point__value">{formatDateTime(b.returnAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-otp-banner">
        <div className="mb-otp-banner__left">
          <div className="mb-otp-banner__icon">
            <Icon name="key" size={18} />
          </div>
          <div>
            <span className="mb-otp-banner__label">Pickup OTP</span>
            <div className="mb-otp-banner__value">{b.pickupOtp || "----"}</div>
          </div>
          <button className="mb-otp-copy-btn" type="button" onClick={onCopyOtp}>
            <Icon name="receiptLong" size={13} />
            Copy
          </button>
        </div>
        <div className="mb-footer-actions">
          <button className="mb-btn-danger" type="button" disabled={busy} onClick={onCancel}>
            {busy ? "..." : "Cancel"}
          </button>
          <button className="mb-btn-primary" type="button" disabled={busy} onClick={onDownloadInvoice}>
            Invoice
            <Icon name="arrowRight" size={15} color="#FFFFFF" />
          </button>
        </div>
      </div>
    </div>
  );
}

const PAST_STATUS_LABEL = {
  completed: "Completed & Returned",
  cancelled: "Cancelled",
  expired: "Hold Expired",
};

function PastCard({ booking: b, busy, onInvoice, onBookAgain }) {
  const isCompleted = b.status === "completed";
  return (
    <div className="mb-card">
      <div className="mb-card__head">
        <div className="mb-card__head-left">
          <span className={isCompleted ? "mb-status-badge mb-status-badge--completed" : "mb-status-badge mb-status-badge--cancelled"}>
            {PAST_STATUS_LABEL[b.status] || b.status}
          </span>
          <span className="mb-order-id">Order #{bookingRef(b)}</span>
        </div>
        <span className="mb-tag-muted">{isCompleted ? `Returned ${formatDate(b.return?.completedAt)}` : `Updated ${formatDate(b.updatedAt)}`}</span>
      </div>

      <div className="mb-vehicle-row">
        <div className="mb-vehicle-media">
          {b.vehicleSnapshot.image ? (
            <img src={b.vehicleSnapshot.image} alt={b.vehicleSnapshot.name} className="mb-vehicle-media__img" />
          ) : (
            <Icon name="twoWheeler" size={36} color="#869efd" />
          )}
          <span className="mb-vehicle-media__tag">{b.vehicleSnapshot.transmission || b.vehicleSnapshot.category}</span>
        </div>
        <div className="mb-vehicle-body">
          <div className="mb-vehicle-name-row">
            <span className="mb-vehicle-name">{b.vehicleSnapshot.name}</span>
            <span className="mb-vehicle-price">
              ₹{b.pricing.estimatedAmount.toLocaleString("en-IN")}
              {isCompleted && b.return?.extraPaymentTotal > 0 && <span className="mb-vehicle-price-sub mb-vehicle-price-sub--warn">+₹{b.return.extraPaymentTotal} Extra</span>}
            </span>
          </div>
          <div className="mb-vehicle-meta">
            <strong>{b.vehicleSnapshot.plate || "—"}</strong>
            <span>·</span>
            <span>{b.shopSnapshot.shopName}</span>
          </div>
          {isCompleted ? (
            <div className="mb-stats-row">
              <span>
                Total Distance: <strong>{b.return?.kmTraveled != null ? `${b.return.kmTraveled} km` : "—"}</strong>
              </span>
              <span>
                Net Settlement: <strong>₹{Math.abs(b.return?.netSettlement ?? b.pricing.deposit).toLocaleString("en-IN")}</strong>
              </span>
              <span className="mb-stats-row__good">{(b.return?.netSettlement ?? 0) >= 0 ? "Refund Issued" : "Additional Collected"}</span>
            </div>
          ) : (
            <div className="mb-stats-row">
              <span>{formatDateTime(b.pickupAt)} – {formatDateTime(b.returnAt)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="mb-card__footer">
        {isCompleted ? (
          <button className="mb-invoice-link" type="button" disabled={busy} onClick={onInvoice}>
            <Icon name="receiptLong" size={15} />
            {busy ? "Preparing PDF..." : "View Tax Invoice (PDF)"}
          </button>
        ) : (
          <span />
        )}
        <div className="mb-footer-actions">
          <button className="mb-btn-tag" type="button" onClick={onBookAgain}>
            Book Again
          </button>
        </div>
      </div>
    </div>
  );
}
