import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { WalkInStepper } from "../../components/WalkInStepper";
import "../../styles/shop-walkin-flow.css";

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const dateStr = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${dateStr}, ${timeStr}`;
}

export default function ShopWalkInPayment() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state;

  useEffect(() => {
    if (!state?.vehicle) navigate("/shop/walkin/user-details", { replace: true });
  }, [state, navigate]);

  const { vehicle, pickupAt, returnAt, userId, phone, name } = state || {};

  const [amountReceived, setAmountReceived] = useState(0);
  const [receivedTouched, setReceivedTouched] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState(null);
  const [done, setDone] = useState(false);

  const days = useMemo(() => {
    if (!pickupAt || !returnAt) return 1;
    const hours = (new Date(returnAt) - new Date(pickupAt)) / (1000 * 60 * 60);
    return Math.max(1, Math.ceil(hours / 24));
  }, [pickupAt, returnAt]);

  if (!vehicle) return null;

  const discountMultiplier = days >= 7 && vehicle.weeklyDiscount ? 1 - vehicle.weeklyDiscount / 100 : 1;
  const baseRental = Math.round(days * vehicle.dailyRate * discountMultiplier);
  const deposit = vehicle.deposit || 0;
  const totalPayable = Math.max(0, baseRental + deposit);

  const received = receivedTouched ? Number(amountReceived) || 0 : totalPayable;
  const change = received - totalPayable;
  const canConfirm = received >= totalPayable;

  async function handleConfirm() {
    if (!canConfirm) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const token = localStorage.getItem("accessToken");
      const booking = await apiFetch("/bookings/walkin", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          vehicleId: vehicle._id || vehicle.vehicleId,
          userId,
          pickupAt: new Date(pickupAt).toISOString(),
          returnAt: new Date(returnAt).toISOString(),
        }),
      });
      setDone(true);
      setTimeout(() => navigate(`/shop/bookings/${booking._id}/pickup`), 1000);
    } catch (err) {
      setConfirmError(err.message);
    } finally {
      setConfirming(false);
    }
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

      <WalkInStepper active="payment" />

      <div className="wk-pay-grid">
        <div className="wk-pay-col">
          <div className="wk-card">
            <div className="wk-vehicle-card">
              <div className="wk-vehicle-card__icon">
                <Icon name="twoWheeler" size={24} color="#0034A8" />
              </div>
              <div className="wk-vehicle-card__body">
                <div className="wk-vehicle-card__name-row">
                  <span className="wk-vehicle-card__name">{vehicle.name}</span>
                  <span className="wk-vehicle-card__rate">₹{vehicle.dailyRate} / day</span>
                </div>
                <span className="wk-vehicle-card__meta">
                  {vehicle.spec}
                  {vehicle.specSub ? ` • ${vehicle.specSub}` : ""}
                </span>
              </div>
            </div>

            <div className="wk-window-row">
              <div className="wk-window-row__item">
                <Icon name="calendar" size={18} color="#0034A8" />
                <div>
                  <span className="wk-window-row__label">Handover</span>
                  <span className="wk-window-row__value">{formatWindow(pickupAt)}</span>
                </div>
              </div>
              <div className="wk-window-row__item">
                <Icon name="assignmentReturn" size={18} color="#3f58b2" />
                <div>
                  <span className="wk-window-row__label">Scheduled Return</span>
                  <span className="wk-window-row__value">{formatWindow(returnAt)}</span>
                </div>
              </div>
              <span className="wk-window-badge">
                {days} Day{days > 1 ? "s" : ""}
              </span>
            </div>

            <div className="wk-window-row">
              <div className="wk-window-row__item">
                <Icon name="user" size={18} color="#0034A8" />
                <div>
                  <span className="wk-window-row__label">Rider</span>
                  <span className="wk-window-row__value">{name || "—"}</span>
                </div>
              </div>
              <div className="wk-window-row__item">
                <Icon name="phone" size={18} color="#3f58b2" />
                <div>
                  <span className="wk-window-row__label">Phone</span>
                  <span className="wk-window-row__value">+91 {phone || "—"}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="wk-card">
            <div className="wk-card__head">
              <span className="wk-card__title">Payment Method</span>
              <p className="wk-card__subtitle">Walk-in terminal checkout — cash settlement only.</p>
            </div>

            <div className="wk-pay-method">
              <div className="wk-pay-method__left">
                <Icon name="cash" size={22} color="#0034A8" />
                <span className="wk-pay-method__title">Cash On Desk</span>
              </div>
              <span className="wk-pay-method__badge">Immediate Handover</span>
            </div>

            <div className="wk-cash-grid">
              <div>
                <label>Amount Tendered / Received</label>
                <div className="wk-cash-input">
                  <span>₹</span>
                  <input
                    type="number"
                    value={receivedTouched ? amountReceived : totalPayable}
                    onChange={(e) => {
                      setReceivedTouched(true);
                      setAmountReceived(e.target.value);
                    }}
                  />
                </div>
              </div>
              <div>
                <label>Change to Return</label>
                <div className="wk-change-box">
                  <strong className={change < 0 ? "wk-change-box__short" : ""}>₹{Math.abs(change).toLocaleString("en-IN")}</strong>
                  <span>{change < 0 ? "Short" : "Exact"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="wk-pay-col">
          <div className="wk-card wk-summary-card">
            <div className="wk-summary-head">
              <span className="wk-summary-head__title">
                <Icon name="receiptLong" size={18} color="#0034A8" />
                Booking Order Summary
              </span>
            </div>

            <div className="wk-summary-lines">
              <div className="wk-summary-line">
                <div className="wk-summary-line__label">
                  <span>Base Rental Charge</span>
                  <span className="wk-summary-line__sub">
                    {days} Day{days > 1 ? "s" : ""} @ ₹{vehicle.dailyRate}/day
                  </span>
                </div>
                <span className="wk-summary-line__value">₹{baseRental.toLocaleString("en-IN")}</span>
              </div>

              <div className="wk-summary-line">
                <div className="wk-summary-line__label">
                  <span>Refundable Security Deposit</span>
                  <span className="wk-summary-line__sub">Returned in full if no damage/overage</span>
                </div>
                <span className="wk-summary-line__value">₹{deposit.toLocaleString("en-IN")}</span>
              </div>

              <div className="wk-summary-divider" />

              <div className="wk-summary-total">
                <div className="wk-summary-total__label">
                  <span>Total Payable Now</span>
                </div>
                <span className="wk-summary-total__value">₹{totalPayable.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <button className="wk-confirm-btn" disabled={!canConfirm || confirming} onClick={handleConfirm}>
              <Icon name={confirming ? "clock" : "checkCircle"} size={18} color="#FFFFFF" />
              {confirming ? "Finalizing Booking..." : "Confirm Booking"}
            </button>
            {!canConfirm && <p className="wk-summary-note">Amount received is short by ₹{Math.abs(change).toLocaleString("en-IN")}.</p>}
            {confirmError && <p className="wk-summary-note" style={{ color: "#ba1a1a" }}>{confirmError}</p>}
          </div>
        </div>
      </div>

      {done && (
        <div className="wk-success-overlay">
          <div className="wk-success-card">
            <div className="wk-success-icon">
              <Icon name="checkCircle" size={32} color="#004C1D" />
            </div>
            <h2>Booking Confirmed</h2>
            <p>Cash received. Redirecting to vehicle hand-over…</p>
          </div>
        </div>
      )}
    </div>
  );
}
