import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../../components/Icon";
import { WalkInStepper } from "../../components/WalkInStepper";
import "../../styles/shop-walkin-flow.css";

const FALLBACK_VEHICLE = {
  name: "Honda Activa 6G",
  brand: "Honda",
  category: "Scooter",
  spec: "110cc",
  specSub: "Automatic Petrol",
  dailyRate: 450,
  deposit: 1000,
  weeklyDiscount: 0,
};

const VERIFIED_DEMO = { phone: "98234 11092", name: "Kurnia Lee" };
const NEW_DEMO = { phone: "", name: "" };

export default function ShopWalkInUserDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const vehicle = state.vehicle || FALLBACK_VEHICLE;
  const { pickupAt, returnAt } = state;

  const [userMode, setUserMode] = useState(state.userMode || "verified");
  const [phone, setPhone] = useState(state.phone ?? VERIFIED_DEMO.phone);
  const [name, setName] = useState(state.name ?? VERIFIED_DEMO.name);
  const [sending, setSending] = useState(false);

  function switchMode(mode) {
    setUserMode(mode);
    if (mode === "verified") {
      setPhone(VERIFIED_DEMO.phone);
      setName(VERIFIED_DEMO.name);
    } else {
      setPhone(NEW_DEMO.phone);
      setName(NEW_DEMO.name);
    }
  }

  const phoneDigits = phone.replace(/\D/g, "");
  const canSend = phoneDigits.length === 10 && name.trim().length > 0;

  function handleSendOtp() {
    // OTP verification is disabled for now (no SMS provider live yet) — go
    // straight to payment instead of the OTP screen. The OTP screen/route
    // stays in place, just skipped here; re-point this at
    // "/shop/walkin/otp" once verification is back on.
    if (!canSend) return;
    setSending(true);
    setTimeout(() => {
      setSending(false);
      navigate("/shop/walkin/payment", { state: { vehicle, pickupAt, returnAt, userMode, phone, name } });
    }, 800);
  }

  return (
    <div className="wk-page">
      <div className="wk-breadcrumb">
        <Link to="/shop/bookings">Bookings</Link>
        <Icon name="chevronRight" size={14} />
        <span className="wk-breadcrumb__current">Manual Booking</span>
      </div>

      <div className="wk-title-row">
        <h1>Manual Booking</h1>
        <span className="wk-title-dot" />
        <span className="wk-title-vehicle">{vehicle.name}</span>
      </div>

      <WalkInStepper active="user" />

      <div className="wk-body">
        <div className="wk-card">
          <div className="wk-vehicle-snapshot">
            <div className="wk-vehicle-snapshot__icon">
              <Icon name="twoWheeler" size={22} color="#0034A8" />
            </div>
            <div className="wk-vehicle-snapshot__body">
              <span className="wk-vehicle-snapshot__name">{vehicle.name}</span>
              <span className="wk-vehicle-snapshot__meta">
                {vehicle.spec}
                {vehicle.specSub ? ` • ${vehicle.specSub}` : ""}
              </span>
            </div>
            <div className="wk-vehicle-snapshot__rate">
              <strong>₹{vehicle.dailyRate}</strong>
              <span>/ day</span>
            </div>
          </div>

          <div className="wk-card__head">
            <div className="wk-card__head-row">
              <span className="wk-card__title">Customer / Rider Identification</span>
              <div className="wk-mode-switch">
                <button
                  type="button"
                  className={userMode === "verified" ? "wk-mode-switch__active" : ""}
                  onClick={() => switchMode("verified")}
                >
                  Verified User
                </button>
                <button type="button" className={userMode === "new" ? "wk-mode-switch__active" : ""} onClick={() => switchMode("new")}>
                  New Walk-in
                </button>
              </div>
            </div>
            <p className="wk-card__subtitle">Enter the customer's phone number to fetch their existing profile or register a new walk-in rider.</p>
          </div>

          <div className="wk-field">
            <label>
              <span>Customer Phone Number *</span>
            </label>
            <div className="wk-field-row">
              <div className="wk-phone-prefix">
                <span>🇮🇳</span>
                <span>+91</span>
              </div>
              <div className="wk-input-wrap">
                <input type="tel" placeholder="Enter 10-digit mobile" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={11} />
                {userMode === "verified" && phoneDigits.length === 10 && <Icon name="checkCircle" size={18} color="#004C1D" />}
              </div>
            </div>
          </div>

          {userMode === "verified" ? (
            <div className="wk-user-banner wk-user-banner--verified">
              <div className="wk-user-banner__icon">
                <Icon name="verifiedUser" size={16} />
              </div>
              <div className="wk-user-banner__body">
                <div className="wk-user-banner__title-row">
                  <span className="wk-user-banner__title">Existing user · Verified</span>
                  <span className="wk-user-banner__badge">KYC on file</span>
                </div>
                <p className="wk-user-banner__note">Profile matched from a prior rental. Identity will be confirmed again via OTP.</p>
              </div>
            </div>
          ) : (
            <div className="wk-user-banner wk-user-banner--new">
              <div className="wk-user-banner__icon">
                <Icon name="personAdd" size={16} />
              </div>
              <div className="wk-user-banner__body">
                <div className="wk-user-banner__title-row">
                  <span className="wk-user-banner__title">New Rider Record</span>
                  <span className="wk-user-banner__badge">KYC pending</span>
                </div>
                <p className="wk-user-banner__note">No profile linked to this number yet. Physical DL verification is required at pickup.</p>
              </div>
            </div>
          )}

          <div className="wk-field">
            <label>
              <span>Rider Full Name *</span>
            </label>
            <div className="wk-input-wrap wk-input-wrap--icon-left">
              <Icon name="user" size={16} />
              <input type="text" placeholder="Enter government photo ID legal name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <p className="wk-hint">Name exactly as printed on the valid motor vehicle driving licence presented at the yard desk.</p>
          </div>

          <button className="wk-primary-btn" disabled={!canSend || sending} onClick={handleSendOtp}>
            <Icon name={sending ? "clock" : "send"} size={18} color="#FFFFFF" />
            {sending ? "Dispatching OTP..." : "Send OTP to User"}
          </button>
        </div>
      </div>
    </div>
  );
}
