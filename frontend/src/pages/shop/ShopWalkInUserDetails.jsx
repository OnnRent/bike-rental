import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { WalkInStepper } from "../../components/WalkInStepper";
import "../../styles/shop-walkin-flow.css";

export default function ShopWalkInUserDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const { vehicle, pickupAt, returnAt } = state;

  // Reached without a vehicle picked (direct link, refresh) — bounce back to
  // Bookings to start the walk-in flow properly instead of faking one.
  useEffect(() => {
    if (!vehicle) navigate("/shop/bookings", { replace: true });
  }, [vehicle, navigate]);

  const [phone, setPhone] = useState(state.phone ?? "");
  const [name, setName] = useState(state.name ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const phoneDigits = phone.replace(/\D/g, "");
  const canContinue = phoneDigits.length === 10 && name.trim().length > 0;

  async function handleContinue() {
    if (!canContinue) return;
    setSubmitting(true);
    setError(null);
    try {
      const token = localStorage.getItem("accessToken");
      // Looks the rider up by phone; only creates a new account if none
      // exists yet — an existing user's name/profile is left untouched.
      const user = await apiFetch("/users/walkin", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone: phoneDigits, name: name.trim() }),
      });
      navigate("/shop/walkin/payment", { state: { vehicle, pickupAt, returnAt, userId: user._id, phone: user.phone, name: user.name } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!vehicle) return null;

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
            </div>
            <p className="wk-card__subtitle">Enter the customer's phone number and name. If they already have an account it's used as-is; otherwise one is created.</p>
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
              </div>
            </div>
          </div>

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

          {error && <div className="wk-hint" style={{ color: "#ba1a1a" }}>{error}</div>}

          <button className="wk-primary-btn" disabled={!canContinue || submitting} onClick={handleContinue}>
            <Icon name={submitting ? "clock" : "arrowRight"} size={18} color="#FFFFFF" />
            {submitting ? "Checking..." : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
