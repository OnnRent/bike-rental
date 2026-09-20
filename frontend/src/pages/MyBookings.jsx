import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { VEHICLES } from "../data/dummyVehicles";
import "../styles/home-page.css";
import "../styles/my-bookings-page.css";

const TABS = [
  { key: "all", label: "All Bookings" },
  { key: "upcoming", label: "Upcoming" },
  { key: "active", label: "Current / Active" },
  { key: "past", label: "Past" },
];

const activeVehicle = VEHICLES.find((v) => v.id === "activa-6g");
const upcomingVehicle = VEHICLES.find((v) => v.id === "nmax-155");
const pastVehicle = VEHICLES.find((v) => v.id === "classic-350");

const BOOKINGS = {
  active: {
    orderId: "GBH-7740",
    vehicle: activeVehicle,
    tag: "Auto CVT",
    startOdo: "14,210 km",
    fuelPercent: 85,
    startedAt: "Today, 08:30 AM",
    dueReturnAt: "Tomorrow, 08:30 AM",
  },
  upcoming: {
    orderId: "GBH-8921",
    vehicle: upcomingVehicle,
    tag: `${upcomingVehicle.engine.value}`,
    amountPaid: 1450,
    pickupAt: "24 Oct, 10:00 AM",
    dropoffAt: "26 Oct, 10:00 AM",
    pickupOtp: "4829",
  },
  past: {
    orderId: "GBH-6512",
    vehicle: pastVehicle,
    tag: `${pastVehicle.engine.value}`,
    amount: 3000,
    extraKmFee: 160,
    returnedOn: "14 Oct 2024",
    totalDistance: "320 km",
  },
};

export default function MyBookings() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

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

  const q = search.trim().toLowerCase();
  function matches(b) {
    if (!q) return true;
    return `${b.vehicle.brand} ${b.vehicle.model} ${b.vehicle.plate || ""} ${b.orderId}`.toLowerCase().includes(q);
  }

  const showActive = (tab === "all" || tab === "active") && matches(BOOKINGS.active);
  const showUpcoming = (tab === "all" || tab === "upcoming") && matches(BOOKINGS.upcoming);
  const showPast = (tab === "all" || tab === "past") && matches(BOOKINGS.past);
  const noResults = !showActive && !showUpcoming && !showPast;

  const counts = useMemo(
    () => ({
      all: 3,
      upcoming: 1,
      active: 1,
      past: 1,
    }),
    [],
  );

  function bookAgain(vehicle) {
    navigate(`/vehicles/${vehicle.id}`, { state: { vehicle } });
  }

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
                <p className="mb-hero__sub">
                  Track and manage your upcoming, current and past two-wheeler reservations in Goa. Inspect pickup OTPs and return summaries.
                </p>
              </div>
              <div className="mb-stats-box">
                <div className="mb-stat">
                  <span className="mb-stat__label">Total Trips</span>
                  <span className="mb-stat__value">{counts.all} Rides</span>
                </div>
                <div className="mb-stat-divider" />
                <div className="mb-stat">
                  <span className="mb-stat__label">Clean Safety</span>
                  <span className="mb-stat__value mb-stat__value--good">100% Verified</span>
                </div>
              </div>
            </div>

            <div className="mb-toolbar">
              <div className="mb-tabs">
                {TABS.map((t) => (
                  <button key={t.key} type="button" className={t.key === tab ? "mb-tab mb-tab--active" : "mb-tab"} onClick={() => setTab(t.key)}>
                    <span>{t.label}</span>
                    <span className={t.key === "active" ? "mb-tab__count mb-tab__count--live" : "mb-tab__count"}>
                      {t.key === "active" ? "1 Live" : counts[t.key]}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mb-toolbar__right">
                <div className="mb-search-wrap">
                  <Icon name="search" size={15} />
                  <input placeholder="Search by Reg or Order ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <button className="mb-filter-btn" type="button" title="Filter options">
                  <Icon name="tune" size={16} />
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="mb-content">
          {noResults ? (
            <div className="mb-empty">No bookings match your search.</div>
          ) : (
            <div className="mb-list">
              {showActive && (
                <ActiveCard
                  data={BOOKINGS.active}
                  onCopyOrder={() => copyText(BOOKINGS.active.orderId, `Order reference copied: #${BOOKINGS.active.orderId}`)}
                  onConsole={() => showToast("Live trip console coming soon")}
                />
              )}
              {showUpcoming && (
                <UpcomingCard
                  data={BOOKINGS.upcoming}
                  onCopyOtp={() => copyText(BOOKINGS.upcoming.pickupOtp, `Pickup OTP ${BOOKINGS.upcoming.pickupOtp} copied to clipboard`)}
                  onViewDetails={() => showToast(`Updated inspection details for #${BOOKINGS.upcoming.orderId}`)}
                />
              )}
              {showPast && (
                <PastCard
                  data={BOOKINGS.past}
                  onInvoice={() => showToast("Preparing tax invoice PDF for download...")}
                  onViewLog={() => showToast(`Trip log for #${BOOKINGS.past.orderId} coming soon`)}
                  onBookAgain={() => bookAgain(BOOKINGS.past.vehicle)}
                />
              )}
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
                  <div className="mb-rider-name">Kurnia Lee</div>
                  <span className="mb-rider-tier">Silver Rider · {counts.all} Rides</span>
                </div>
              </div>
              <button className="mb-side-link" type="button" onClick={() => navigate("/profile")}>
                View Profile
                <Icon name="arrowRight" size={14} color="#0034A8" />
              </button>
            </div>

            <div className="mb-side-card">
              <span className="mb-side-card__title">Need Help?</span>
              <p className="mb-help-desc">Our Goa desk is available 24x7 for pickup, return or payment issues on any booking.</p>
              <div className="mb-help-actions">
                <a href="tel:+911800xxxxxx">
                  <Icon name="phone" size={14} color="#141B2B" />
                  Call
                </a>
                <a href="https://api.whatsapp.com/send?text=Hi%2C%20I%20need%20help%20with%20my%20ONNRENT%20booking." target="_blank" rel="noopener noreferrer">
                  <Icon name="chat" size={14} color="#FFFFFF" />
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="mb-promo-card">
              <span className="mb-promo-card__title">Ready for your next ride?</span>
              <p className="mb-promo-card__desc">Browse scooters, bikes &amp; EVs available right now across Goa.</p>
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

function ActiveCard({ data, onCopyOrder, onConsole }) {
  const v = data.vehicle;
  return (
    <div className="mb-card mb-card--active">
      <div className="mb-card__head">
        <div className="mb-card__head-left">
          <span className="mb-status-badge mb-status-badge--active">
            <span className="mb-status-badge__dot" />
            Active Trip In-Progress
          </span>
          <button className="mb-order-id-btn" type="button" onClick={onCopyOrder}>
            Order #{data.orderId}
          </button>
        </div>
      </div>

      <div className="mb-vehicle-row">
        <div className="mb-vehicle-media">
          <Icon name="twoWheeler" size={36} color="#869efd" />
          <span className="mb-vehicle-media__tag">{data.tag}</span>
        </div>
        <div className="mb-vehicle-body">
          <div className="mb-vehicle-name-row">
            <span className="mb-vehicle-name">
              {v.brand} {v.model} {v.engine.value}
            </span>
            <span className="mb-vehicle-price">
              ₹{v.dailyRate}
              <span>/day</span>
            </span>
          </div>
          <div className="mb-vehicle-meta">
            <span>{v.fullShop.name.split(" - ")[0]} - {v.fullShop.name.split("Hub #")[0].split("- ")[1] || "Calangute"}</span>
          </div>
          <div className="mb-telemetry-grid">
            <div className="mb-telemetry-cell">
              <div className="mb-telemetry-cell__head">
                <span>Start Odo</span>
                <Icon name="gauge" size={13} color="#747686" />
              </div>
              <div className="mb-telemetry-cell__value">{data.startOdo}</div>
            </div>
            <div className="mb-telemetry-cell">
              <div className="mb-telemetry-cell__head">
                <span>Live Range</span>
                <Icon name="batteryCharging" size={13} color="#004C1D" />
              </div>
              <div className="mb-telemetry-cell__value mb-telemetry-cell__value--good">{data.fuelPercent}% Fuel Remaining</div>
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
            <div className="mb-trip-time__value">{data.startedAt}</div>
          </div>
        </div>
        <div className="mb-trip-time">
          <div className="mb-trip-time__icon">
            <Icon name="clock" size={16} />
          </div>
          <div>
            <span className="mb-trip-time__label">Due Return</span>
            <div className="mb-trip-time__value">{data.dueReturnAt}</div>
          </div>
        </div>
      </div>

      <div className="mb-card__footer">
        <div className="mb-footer-note">
          <Icon name="shield" size={15} color="#004C1D" />
          Includes 2 helmets &amp; GPS speed limiter
        </div>
        <div className="mb-footer-actions">
          <button className="mb-btn-primary" type="button" onClick={onConsole}>
            Active Console
          </button>
        </div>
      </div>
    </div>
  );
}

function UpcomingCard({ data, onCopyOtp, onViewDetails }) {
  const v = data.vehicle;
  return (
    <div className="mb-card">
      <div className="mb-card__head">
        <div className="mb-card__head-left">
          <span className="mb-status-badge mb-status-badge--confirmed">Confirmed &amp; Secured</span>
          <span className="mb-order-id">Order #{data.orderId}</span>
        </div>
        <span className="mb-tag-good">
          <Icon name="shield" size={14} />₹{v.deposit.toLocaleString("en-IN")} Deposit
        </span>
      </div>

      <div className="mb-vehicle-row">
        <div className="mb-vehicle-media">
          <Icon name="twoWheeler" size={36} color="#869efd" />
          <span className="mb-vehicle-media__tag">{data.tag}</span>
        </div>
        <div className="mb-vehicle-body">
          <div className="mb-vehicle-name-row">
            <span className="mb-vehicle-name">{v.brand} {v.model}</span>
            <span className="mb-vehicle-price">
              ₹{data.amountPaid.toLocaleString("en-IN")}
              <span className="mb-vehicle-price-sub">Fully Paid</span>
            </span>
          </div>
          <div className="mb-vehicle-meta">
            <strong>{v.plate}</strong>
            <span>·</span>
            <span>{v.fullShop.name}</span>
          </div>
          <div className="mb-schedule-row">
            <div className="mb-schedule-point">
              <Icon name="key" size={15} color="#0034A8" />
              <div>
                <span className="mb-schedule-point__label">Pickup</span>
                <span className="mb-schedule-point__value">{data.pickupAt}</span>
              </div>
            </div>
            <div className="mb-schedule-sep" />
            <div className="mb-schedule-point">
              <Icon name="assignmentReturn" size={15} color="#0034A8" />
              <div>
                <span className="mb-schedule-point__label">Drop-off</span>
                <span className="mb-schedule-point__value">{data.dropoffAt}</span>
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
            <div className="mb-otp-banner__value">{data.pickupOtp}</div>
          </div>
          <button className="mb-otp-copy-btn" type="button" onClick={onCopyOtp}>
            <Icon name="receiptLong" size={13} />
            Copy
          </button>
        </div>
        <button className="mb-btn-primary" type="button" onClick={onViewDetails}>
          View Details
          <Icon name="arrowRight" size={15} color="#FFFFFF" />
        </button>
      </div>
    </div>
  );
}

function PastCard({ data, onInvoice, onViewLog, onBookAgain }) {
  const v = data.vehicle;
  return (
    <div className="mb-card">
      <div className="mb-card__head">
        <div className="mb-card__head-left">
          <span className="mb-status-badge mb-status-badge--completed">Completed &amp; Returned</span>
          <span className="mb-order-id">Order #{data.orderId}</span>
        </div>
        <span className="mb-tag-muted">Returned {data.returnedOn}</span>
      </div>

      <div className="mb-vehicle-row">
        <div className="mb-vehicle-media">
          <Icon name="twoWheeler" size={36} color="#869efd" />
          <span className="mb-vehicle-media__tag">{data.tag}</span>
        </div>
        <div className="mb-vehicle-body">
          <div className="mb-vehicle-name-row">
            <span className="mb-vehicle-name">{v.brand} {v.model}</span>
            <span className="mb-vehicle-price">
              ₹{data.amount.toLocaleString("en-IN")}
              <span className="mb-vehicle-price-sub mb-vehicle-price-sub--warn">+₹{data.extraKmFee} Extra km</span>
            </span>
          </div>
          <div className="mb-vehicle-meta">
            <strong>{v.plate}</strong>
            <span>·</span>
            <span>{v.fullShop.name}</span>
          </div>
          <div className="mb-stats-row">
            <span>
              Total Distance: <strong>{data.totalDistance}</strong>
            </span>
            <span>
              Deposit Refund: <strong>₹{v.deposit.toLocaleString("en-IN")}</strong>
            </span>
            <span className="mb-stats-row__good">RTO Cleared</span>
          </div>
        </div>
      </div>

      <div className="mb-card__footer">
        <button className="mb-invoice-link" type="button" onClick={onInvoice}>
          <Icon name="receiptLong" size={15} />
          View Tax Invoice (PDF)
        </button>
        <div className="mb-footer-actions">
          <button className="mb-btn-ghost" type="button" onClick={onViewLog}>
            View Log
          </button>
          <button className="mb-btn-tag" type="button" onClick={onBookAgain}>
            Book Again
          </button>
        </div>
      </div>
    </div>
  );
}
