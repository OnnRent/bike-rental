import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { isProfileComplete } from "../utils/roleRouting";
import { Icon } from "../components/Icon";
import { DateTimePicker } from "../components/DateTimePicker";
import { LocationPicker } from "../components/LocationPicker";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AuthRequiredModal } from "../components/AuthRequiredModal";
import "../styles/home-page.css";

const WHY_FEATURES = [
  {
    icon: "fingerprint",
    tint: "#dce1ff",
    color: "#0034a8",
    title: "Quick ID Verification",
    desc: "Show your DL at the shop desk for instant pickup — no big cash deposits or document surrender. DigiLocker instant verification is coming soon.",
    tag: "Fast Shop-side KYC",
    tagColor: "#0034a8",
  },
  {
    icon: "checkCircle",
    tint: "#dcffe4",
    color: "#004c1d",
    title: "Free Cancellation",
    desc: "Plans change — cancel any confirmed booking up to 4 hours before pickup at no extra cost, with unlimited kms on select rides.",
    tag: "Cancel up to 4 hrs before pickup",
    tagColor: "#004c1d",
  },
  {
    icon: "headset",
    tint: "#dce1ff",
    color: "#3f58b2",
    title: "24/7 Roadside Assist",
    desc: "Puncture, fuel dry-out, or battery down? Dedicated rapid-response technicians reach you wherever you're riding.",
    tag: "Toll-Free SOS Hotline",
    tagColor: "#3f58b2",
  },
];

const TRUST_BADGES = [
  { icon: "shield", label: "Directorate of Transport Authorized" },
  { icon: "receiptLong", label: "Zero Hidden Surge Fees at Check-in" },
  { icon: "refresh", label: "Instant Deposit Refunds in 2 Hours" },
  { icon: "gauge", label: "Regular Maintenance & Brake Checked" },
];

function toDatetimeLocal(date) {
  const d = new Date(date);
  const offsetMs = d.getTimezoneOffset() * 60 * 1000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}
function defaultPickup() {
  const d = new Date();
  d.setMinutes(Math.ceil(d.getMinutes() / 30) * 30, 0, 0);
  return toDatetimeLocal(d);
}
// Drop-off time is always fixed at 7:00 AM — only the date is user-chosen.
const RETURN_HOUR = 7;
const RETURN_MINUTE = 0;

function defaultReturn(pickupLocal) {
  const d = new Date(pickupLocal);
  d.setDate(d.getDate() + 2);
  d.setHours(RETURN_HOUR, RETURN_MINUTE, 0, 0);
  return toDatetimeLocal(d);
}

function Home() {
  const navigate = useNavigate();
  const [location, setLocation] = useState("Haldwani");

  const [pickupAt, setPickupAt] = useState(defaultPickup());
  const [returnAt, setReturnAt] = useState(defaultReturn(defaultPickup()));
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Catches sessions that logged in before the password requirement
  // existed — an existing rider with no password on file is still
  // "incomplete" and gets funneled to Complete Profile, same as a brand-new
  // signup. (Shop-owner/admin sessions never reach this: UserAreaGuard bounces
  // them to their own home before this component's effects run.)
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((me) => {
        if (me.role === "user" && !isProfileComplete(me)) {
          navigate("/complete-profile");
        }
      })
      .catch(() => {});
  }, [navigate]);

  const durationHours = Math.max(1, Math.round((new Date(returnAt) - new Date(pickupAt)) / (1000 * 60 * 60)));
  const durationDays = Math.max(1, Math.ceil(durationHours / 24));
  const durationLabel = `${durationDays} Day${durationDays > 1 ? "s" : ""} (${durationHours} hrs)`;

  // Moving pickup past the current drop-off would otherwise leave a
  // return < pickup window silently selectable — push drop-off forward by
  // the same amount so the trip length the rider already picked is kept.
  function handlePickupChange(nextPickup) {
    setPickupAt(nextPickup);
    if (new Date(returnAt) <= new Date(nextPickup)) {
      const preservedDurationMs = Math.max(new Date(returnAt) - new Date(pickupAt), 24 * 60 * 60 * 1000);
      const nextReturn = new Date(new Date(nextPickup).getTime() + preservedDurationMs);
      nextReturn.setHours(RETURN_HOUR, RETURN_MINUTE, 0, 0);
      // Forcing the fixed 7 AM drop-off time can land it back at/before the
      // new pickup on the same day — bump a day forward when that happens.
      if (nextReturn <= new Date(nextPickup)) nextReturn.setDate(nextReturn.getDate() + 1);
      setReturnAt(toDatetimeLocal(nextReturn));
    }
  }

  function handleSearch() {
    if (!localStorage.getItem("accessToken")) {
      setAuthModalOpen(true);
      return;
    }
    navigate("/search", { state: { location, pickupAt, returnAt } });
  }

  return (
    <div className="hm-page">
      <SiteHeader />

      <main className="hm-main">
        <div className="hm-container">
          <section className="hm-hero">
            <span className="hm-hero__badge">
              <Icon name="checkCircle" size={13} />
              RTO Approved Fleet · Wide Pickup
            </span>
            <h1>Rent a bike or scooter</h1>
            </section>

          <section className="hm-search-card">
            <div className="hm-search-grid">
              <div className="hm-search-cell hm-search-cell--location">
                <span className="hm-search-cell__label">Pickup &amp; return location</span>
                <LocationPicker value={location} onChange={setLocation} />
              </div>

              <div className="hm-search-cell">
                <DateTimePicker label="Pickup date & time" value={pickupAt} onChange={handlePickupChange} min={toDatetimeLocal(new Date())} />
              </div>

              <div className="hm-search-cell">
                <div className="hm-search-cell__label-row">
                  <span className="hm-search-cell__label">Drop-off date &amp; time</span>
                  <span className="hm-duration-badge">{durationLabel}</span>
                </div>
                <DateTimePicker
                  value={returnAt}
                  onChange={setReturnAt}
                  min={pickupAt}
                  lockedTime={{ hour24: RETURN_HOUR, minute: RETURN_MINUTE }}
                />
              </div>

              <div className="hm-search-cell">
                <button className="hm-search-btn" type="button" onClick={handleSearch}>
                  <Icon name="search" size={18} color="#FFFFFF" />
                  Search
                </button>
              </div>
            </div>
          </section>

          <section className="hm-why">
            <div className="hm-why__head">
              <span className="hm-section-eyebrow">Unmatched Reliability</span>
              <h2 className="hm-section-title">Why Rent With ONNRENT?</h2>
            </div>
            <div className="hm-why-grid">
              {WHY_FEATURES.map((f) => (
                <div className="hm-why-card" key={f.title}>
                  <div className="hm-why-card__icon" style={{ background: f.tint }}>
                    <Icon name={f.icon} size={22} color={f.color} />
                  </div>
                  <div className="hm-why-card__body">
                    <span className="hm-why-card__title">{f.title}</span>
                    <p className="hm-why-card__desc">{f.desc}</p>
                    <span className="hm-why-card__tag" style={{ color: f.tagColor }}>
                      {f.tag}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="hm-trust-bar">
            {TRUST_BADGES.map((b) => (
              <div className="hm-trust-bar__item" key={b.label}>
                <Icon name={b.icon} size={18} color="#0034A8" />
                {b.label}
              </div>
            ))}
          </section>
        </div>
      </main>

      <SiteFooter />

      <AuthRequiredModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        desc="Log in to search available vehicles and book your ride."
      />
    </div>
  );
}

export default Home;
