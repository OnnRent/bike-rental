import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import "../../styles/shop-pickup-inspection.css";
import "../../styles/shop-return-flow.css";

export default function ShopReturnSettlement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { bookingId } = useParams();
  const token = localStorage.getItem("accessToken");
  const carried = location.state || null;

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [charges, setCharges] = useState([]);

  useEffect(() => {
    if (!carried) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    apiFetch(`/bookings/${bookingId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (cancelled) return;
        setBooking(data);
        setCharges([
          {
            key: "km",
            icon: "gauge",
            label: "Extra Distance",
            tag: carried.overageKm ? `${carried.overageKm} km over plan` : undefined,
            note: carried.overageKm
              ? `${carried.overageKm} km over the reference plan limit — unlimited km policy, not charged.`
              : "Unlimited kilometers on every plan — no distance charges.",
            value: carried.overageFee || 0,
          },
          {
            key: "late",
            icon: "clock",
            label: "Late Return Penalty",
            tag: carried.lateStatusLabel || "Within Grace",
            note:
              carried.lateHours > 3
                ? `Returned ${carried.lateHours.toFixed(1)} hrs past schedule — over the 3hr grace, so a full day is charged instead of hourly.`
                : carried.lateHours > 0
                  ? `Returned ${carried.lateHours.toFixed(1)} hrs past schedule — charged hourly (within the 3hr grace).`
                  : "Returned on or before the scheduled drop-off time — no late charge.",
            value: carried.lateFee || 0,
          },
          {
            key: "fuel",
            icon: "fuel",
            label: "Fuel Shortfall",
            tag: carried.fuelShortfallPercent ? `${carried.fuelShortfallPercent}% below handover` : undefined,
            note: carried.fuelShortfallPercent
              ? `Return fuel is ${carried.fuelShortfallPercent}% below the pickup reading. No fuel charge policy — not charged.`
              : "Fuel level matches handover — no charge.",
            value: carried.fuelFee || 0,
          },
          {
            key: "damage",
            icon: "alert",
            label: "Damage / Cleaning Fee",
            note: "No new damage or excessive dirt noted during inspection.",
            value: 0,
          },
        ]);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, token, carried]);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [done, setDone] = useState(false);

  function updateCharge(key, value) {
    setCharges((prev) => prev.map((c) => (c.key === key ? { ...c, value: Math.max(0, Number(value) || 0) } : c)));
  }
  function resetCharge(key) {
    updateCharge(key, 0);
  }
  function waiveAll() {
    setCharges((prev) => prev.map((c) => ({ ...c, value: 0 })));
  }

  const totalDue = useMemo(() => charges.reduce((sum, c) => sum + c.value, 0), [charges]);
  const depositHeld = booking?.pricing?.deposit || 0;
  const netAmount = depositHeld - totalDue;
  const isRefund = netAmount >= 0;

  async function handleCompleteReturn() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiFetch(`/bookings/${bookingId}/return`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          odometerOut: carried.odometerOut,
          fuelOutPercent: carried.fuelOutPercent,
          charges: charges.map((c) => ({ key: c.key, label: c.label, amount: c.value })),
          checklist: carried.checklist,
        }),
      });
      setDone(true);
      setTimeout(() => navigate("/shop/bookings"), 1200);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!carried) {
    return (
      <div className="pk-page">
        <div className="pk-card">
          Missing inspection data — go back and complete the{" "}
          <Link to={`/shop/bookings/${bookingId}/return`}>return inspection</Link> first.
        </div>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="pk-page">
        <div className="pk-card">Loading booking...</div>
      </div>
    );
  }
  if (loadError || !booking) {
    return (
      <div className="pk-page">
        <div className="pk-card">{loadError || "Booking not found"}</div>
      </div>
    );
  }

  const renter = booking.userSnapshot?.name || "—";
  const vehicleName = booking.vehicleSnapshot?.name || "—";
  const plate = booking.vehicleSnapshot?.plate || "—";

  return (
    <div className="pk-page">
      <div className="pk-breadcrumb">
        <Link to="/shop/bookings">Bookings</Link>
        <Icon name="chevronRight" size={14} />
        <Link to={`/shop/bookings/${bookingId}`} state={{ status: "Active" }} className="pk-breadcrumb__chip">
          #{bookingId.slice(-6).toUpperCase()} ({renter})
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="pk-breadcrumb__current">Extra Payment &amp; Return Closure</span>
      </div>

      <div className="pk-header">
        <div className="pk-header__left">
          <div className="pk-header__icon">
            <Icon name="receiptLong" size={22} color="#FFFFFF" />
          </div>
          <div>
            <h1>Extra Charges &amp; Return Settlement</h1>
            <p>Review and adjust extra charges. Values default to ₹0 where no penalty applies.</p>
          </div>
        </div>
        <div className="rt-quick-pills">
          <div className="rt-quick-pill">
            <Icon name="twoWheeler" size={18} color="#3f58b2" />
            <div>
              <span>Vehicle</span>
              <strong>
                {vehicleName} • {plate}
              </strong>
            </div>
          </div>
          <div className="rt-quick-pill">
            <Icon name="clock" size={18} color="#004C1D" />
            <div>
              <span>Deposit Held</span>
              <strong className="rt-quick-pill__good">₹{depositHeld.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="pk-grid">
        <div className="pk-col-left">
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">
                  <Icon name="receiptLong" size={16} />
                </span>
                <div>
                  <h2>Itemized Charges</h2>
                  <p className="pk-step-desc">Click inputs to edit or waive charges instantly</p>
                </div>
              </div>
              <button className="rt-waive-btn" onClick={waiveAll}>
                <Icon name="close" size={14} />
                Waive All to ₹0
              </button>
            </div>

            <div className="rt-charge-list">
              {charges.map((c) => (
                <div className="rt-charge-row" key={c.key}>
                  <div className="rt-charge-row__left">
                    <span className="rt-charge-row__icon">
                      <Icon name={c.icon} size={18} color="#0034A8" />
                    </span>
                    <div>
                      <div className="rt-charge-row__title">
                        <span>{c.label}</span>
                        {c.tag && <span className="rt-charge-row__tag">{c.tag}</span>}
                      </div>
                      <span className="rt-charge-row__note">{c.note}</span>
                    </div>
                  </div>
                  <div className="rt-charge-row__right">
                    <div className="rt-charge-input">
                      <span>₹</span>
                      <input type="number" min="0" value={c.value} onChange={(e) => updateCharge(c.key, e.target.value)} />
                    </div>
                    <button title="Set to ₹0" onClick={() => resetCharge(c.key)}>
                      <Icon name="refresh" size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="pk-col-right">
          <section className="pk-card pk-summary-card">
            <h2 className="pk-summary-title">Return Settlement</h2>

            <div className="rt-settlement-list">
              {charges.map((c) => (
                <div className="rt-settlement-row" key={c.key}>
                  <span>{c.label}</span>
                  <span>₹{c.value.toFixed(2)}</span>
                </div>
              ))}
              <div className="rt-settlement-divider" />
              <div className="rt-settlement-row rt-settlement-row--total">
                <span>Total Additional Due</span>
                <span>₹{totalDue.toFixed(2)}</span>
              </div>
            </div>

            <div className={isRefund ? "rt-net-box rt-net-box--refund" : "rt-net-box rt-net-box--collect"}>
              <div>
                <span>{isRefund ? "Refundable to Renter" : "Additional Collection Required"}</span>
                <p>Deposit held ₹{depositHeld.toFixed(2)} against ₹{totalDue.toFixed(2)} due</p>
              </div>
              <strong>₹{Math.abs(netAmount).toFixed(2)}</strong>
            </div>
            {submitError && <p className="pk-summary-note" style={{ color: "#ba1a1a" }}>{submitError}</p>}
          </section>
        </div>
      </div>

      <div className="pk-sticky-bar">
        <div className="pk-sticky-bar__left">
          <span className="pk-sticky-bar__label">SETTLEMENT TOTAL</span>
          <span className="pk-sticky-bar__title">₹{totalDue.toFixed(2)} due · {isRefund ? "refund" : "collect"} ₹{Math.abs(netAmount).toFixed(2)}</span>
        </div>
        <div className="pk-sticky-bar__actions">
          <Link className="pk-back-btn" to={`/shop/bookings/${bookingId}/return`}>
            <Icon name="chevronLeft" size={16} />
            Back
          </Link>
          <button className="pk-complete-btn" disabled={submitting} onClick={handleCompleteReturn}>
            <Icon name="checkCircle" size={18} color="#FFFFFF" />
            {submitting ? "Closing..." : "Complete Return & Release Deposit"}
          </button>
        </div>
      </div>

      {done && (
        <div className="pk-success-overlay">
          <div className="pk-success-card">
            <div className="pk-success-icon">
              <Icon name="checkCircle" size={32} color="#004C1D" />
            </div>
            <h2>Return Closed</h2>
            <p>Booking settled. Redirecting to bookings…</p>
          </div>
        </div>
      )}
    </div>
  );
}
