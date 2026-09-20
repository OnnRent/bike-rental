import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import "../../styles/shop-pickup-inspection.css";
import "../../styles/shop-return-flow.css";

// Matches the backend's free-km allowance (bookingController.completeReturn):
// days * 125, where days = ceil(duration in hours / 24), minimum 1 day.
const FREE_KM_PER_DAY = 125;
// Delay past the scheduled drop-off is charged per hour up to this many
// hours; beyond it, a full extra day is charged instead of stacking hours.
const LATE_GRACE_HOURS = 3;

// Mileage/fuel/checklist detail — hidden from the UI for now (not deleted,
// we'll bring these back later). Km and fuel were never charged anyway, so
// hiding them doesn't change what's billed — only the late-return charge
// (Return Timestamp section below) stays live.
const SHOW_MILEAGE_SUMMARY = false;
const SHOW_FUEL_INSPECTION = false;
const SHOW_SPEEDOMETER_CAPTURE = false;
const SHOW_CHECKLIST = false;

const CHECKLIST_ITEMS = [
  { key: "body", label: "Physical Body Inspection", note: "No new scratches or dents noted" },
  { key: "helmets", label: "Helmets Returned (2/2)", note: "Main rider + Pillion ISI marked helmets" },
  { key: "keys", label: "Physical Key & RC Pouch", note: "Ignition key + Insurance document card" },
  { key: "toll", label: "Challan & Toll Geofence Check", note: "0 active traffic penalties reported" },
];

function formatDateTimeLocal(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDisplay(date) {
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
}

export default function ShopReturnInspection() {
  const navigate = useNavigate();
  const { bookingId } = useParams();
  const token = localStorage.getItem("accessToken");

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [timestamp, setTimestamp] = useState(() => formatDateTimeLocal(new Date()));
  const [speedoCaptured, setSpeedoCaptured] = useState(true);
  const [endKm, setEndKm] = useState("");
  const [fuelPercent, setFuelPercent] = useState(100);
  const [checklist, setChecklist] = useState(CHECKLIST_ITEMS.map(() => true));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    apiFetch(`/bookings/${bookingId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (cancelled) return;
        setBooking(data);
        if (Number.isFinite(data.pickup?.fuelInPercent)) setFuelPercent(data.pickup.fuelInPercent);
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
  }, [bookingId, token]);

  const allChecked = checklist.every(Boolean);
  const checkedCount = checklist.filter(Boolean).length;

  function toggleCheck(i) {
    setChecklist((c) => c.map((v, idx) => (idx === i ? !v : v)));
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
  const phone = booking.userSnapshot?.phone || "—";
  const vehicleName = booking.vehicleSnapshot?.name || "—";
  const vehicleSpec = [booking.vehicleSnapshot?.spec, booking.vehicleSnapshot?.transmission].filter(Boolean).join(" • ");
  const plate = booking.vehicleSnapshot?.plate || "—";
  const startKm = booking.pickup?.odometerIn ?? 0;
  const pickupFuelPercent = Number.isFinite(booking.pickup?.fuelInPercent) ? booking.pickup.fuelInPercent : 100;
  const dailyRate = booking.pricing?.dailyRate || 0;
  const extraHourRate = booking.pricing?.extraHourRate || 0;
  const scheduledDropoff = new Date(booking.returnAt);

  const days = Math.max(1, Math.ceil((new Date(booking.returnAt) - new Date(booking.pickupAt)) / (1000 * 60 * 60 * 24)));
  const freeKmLimit = days * FREE_KM_PER_DAY;

  const kmTraveled = Math.max(0, Number(endKm) - startKm) || 0;
  const overageKm = Math.max(0, kmTraveled - freeKmLimit);
  // Unlimited km on every plan — overage is still shown for reference, never charged.
  const overageFee = 0;
  const utilizationPercent = freeKmLimit > 0 ? Math.min(Math.round((kmTraveled / freeKmLimit) * 100), 999) : 0;

  const fuelShortfallPercent = Math.max(0, pickupFuelPercent - fuelPercent);
  // No fuel charge policy — shortfall is still shown for reference, never charged.
  const fuelFee = 0;

  // Late-return charge: on time or within LATE_GRACE_HOURS -> the shop's
  // configured hourly rate; beyond it -> a full extra day instead of
  // stacking hourly charges.
  const actualDate = timestamp ? new Date(timestamp) : null;
  const lateMs = actualDate ? actualDate - scheduledDropoff : 0;
  const lateHours = Math.max(0, lateMs / (1000 * 60 * 60));
  const isOverGrace = lateHours > LATE_GRACE_HOURS;
  const lateHoursBilled = isOverGrace ? 0 : Math.ceil(lateHours);
  const lateFee = isOverGrace ? dailyRate : lateHoursBilled * extraHourRate;
  const lateStatusLabel = isOverGrace
    ? `${lateHours.toFixed(1)} hrs late — full day charged`
    : lateHours > 0
      ? `${lateHours.toFixed(1)} hrs late — hourly charge`
      : "Within Grace Window";

  const odometerRequirementMet = !SHOW_SPEEDOMETER_CAPTURE || (Number(endKm) > startKm && speedoCaptured);
  const checklistRequirementMet = !SHOW_CHECKLIST || allChecked;
  const canContinue = odometerRequirementMet && checklistRequirementMet;

  function handleContinue() {
    if (!canContinue) return;
    // Km/fuel/checklist inputs are hidden right now — fall back to harmless
    // defaults (0 km traveled, no fuel shortfall, all-clear checklist) so the
    // still-live late-return charge is the only thing that can be non-zero.
    const odometerOut = SHOW_SPEEDOMETER_CAPTURE ? Number(endKm) : startKm;
    navigate(`/shop/bookings/${bookingId}/return/settlement`, {
      state: {
        odometerOut,
        overageKm,
        overageFee,
        fuelOutPercent: fuelPercent,
        fuelShortfallPercent,
        fuelFee,
        lateHours,
        lateFee,
        lateStatusLabel,
        checklist: CHECKLIST_ITEMS.map((item, i) => ({ label: item.label, checked: checklist[i] })),
      },
    });
  }

  return (
    <div className="pk-page">
      <div className="pk-breadcrumb">
        <Link to="/shop/bookings">Bookings</Link>
        <Icon name="chevronRight" size={14} />
        <Link to={`/shop/bookings/${bookingId}`} state={{ status: "Active" }} className="pk-breadcrumb__chip">
          #{bookingId.slice(-6).toUpperCase()} ({renter})
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="pk-breadcrumb__current">Vehicle Return</span>
      </div>

      <div className="pk-header">
        <div className="pk-header__left">
          <div className="pk-header__icon">
            <Icon name="assignmentReturn" size={22} color="#FFFFFF" />
          </div>
          <div>
            <h1>Vehicle Return — Inspection &amp; Check-in</h1>
            <p>Confirm the return time before closing this rental</p>
          </div>
        </div>
        <div className="pk-header__status">
          <span className="pk-live-dot" />
          Active Check-in
        </div>
      </div>

      <div className="pk-grid">
        <div className="pk-col-left">
          {/* Return timestamp */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">
                  <Icon name="clock" size={16} />
                </span>
                <h2>Return Timestamp</h2>
              </div>
              <span className="pk-progress-badge">Auto-Filled</span>
            </div>
            <div className="pk-step1-grid">
              <div className="pk-field">
                <label>Check-in Date &amp; Time</label>
                <div className="pk-input-wrap">
                  <Icon name="clock" size={18} color="#0034A8" />
                  <input type="datetime-local" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
                </div>
                <p className="pk-hint">Editable for manual dispute resolution</p>
              </div>
              <div className="rt-schedule-box">
                <div>
                  <span>Scheduled Drop-off</span>
                  <span>{formatDisplay(scheduledDropoff)}</span>
                </div>
                <div>
                  <span>Status</span>
                  <span className={lateHours > 0 ? "rt-schedule-box__bad" : "rt-schedule-box__good"}>
                    <Icon name={lateHours > 0 ? "alert" : "checkCircle"} size={13} />
                    {lateStatusLabel}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Speedometer & end KM — hidden for now, kept for later */}
          {SHOW_SPEEDOMETER_CAPTURE && (
            <section className="pk-card">
              <div className="pk-step-head">
                <div className="pk-step-head__left">
                  <span className="pk-step-num">
                    <Icon name="gauge" size={16} />
                  </span>
                  <div>
                    <h2>Speedometer Reading</h2>
                    <p className="pk-step-desc">Capture the dashboard odometer reading for verification</p>
                  </div>
                </div>
              </div>
              <div className="pk-step3-grid">
                <button
                  className={speedoCaptured ? "pk-capture-box pk-capture-box--done" : "pk-capture-box"}
                  onClick={() => setSpeedoCaptured((v) => !v)}
                >
                  <Icon name="gauge" size={26} color={speedoCaptured ? "#869efd" : "#0034A8"} />
                  {speedoCaptured ? (
                    <span className="pk-capture-box__badge">
                      <Icon name="checkCircle" size={12} />
                      Dash Verified
                    </span>
                  ) : (
                    <span className="pk-capture-box__cta">Tap to confirm</span>
                  )}
                </button>
                <div className="pk-field">
                  <label className="pk-field__label-row">
                    <span>End KM (Manual entry)</span>
                  </label>
                  <div className="pk-input-wrap">
                    <Icon name="send" size={16} color="#0034A8" />
                    <input type="number" placeholder="Enter reading from the dash" value={endKm} onChange={(e) => setEndKm(e.target.value)} />
                  </div>
                  <p className="pk-hint">Read directly off the physical dash; validated against rental start reading</p>
                </div>
              </div>
            </section>
          )}

          {/* Mileage summary — hidden for now, kept for later */}
          {SHOW_MILEAGE_SUMMARY && (
            <section className="pk-card">
              <div className="pk-step-head">
                <div className="pk-step-head__left">
                  <span className="pk-step-num">
                    <Icon name="calculate" size={16} />
                  </span>
                  <div>
                    <h2>Computed Mileage Summary</h2>
                    <p className="pk-step-desc">Distance tracking against the contract's free-km quota</p>
                  </div>
                </div>
                {overageKm > 0 && (
                  <span className="rt-badge rt-badge--error">
                    <Icon name="alert" size={13} />
                    Overage Accrued
                  </span>
                )}
              </div>
              <div className="rt-metric-grid">
                <div className="rt-metric">
                  <span>Start KM (Pickup)</span>
                  <strong>{startKm.toLocaleString("en-IN")} km</strong>
                </div>
                <div className="rt-metric">
                  <span>End KM (Drop-off)</span>
                  <strong>{(Number(endKm) || 0).toLocaleString("en-IN")} km</strong>
                </div>
                <div className="rt-metric rt-metric--highlight">
                  <span>Total KM Traveled</span>
                  <strong>{kmTraveled.toLocaleString("en-IN")} km</strong>
                </div>
                <div className="rt-metric">
                  <span>Plan Free Limit</span>
                  <strong>{freeKmLimit} km</strong>
                </div>
              </div>
              <div className="rt-bar-block">
                <div className="rt-bar-block__top">
                  <span>
                    Allowance Utilization ({kmTraveled} / {freeKmLimit} km)
                  </span>
                  <span className={overageKm > 0 ? "rt-bar-block__pct rt-bar-block__pct--error" : "rt-bar-block__pct"}>{utilizationPercent}% of Cap</span>
                </div>
                <div className="rt-bar">
                  <div className="rt-bar__fill" style={{ width: `${Math.min((kmTraveled / freeKmLimit) * 100, 100)}%` }} />
                  {overageKm > 0 && <div className="rt-bar__over" style={{ width: `${Math.min((overageKm / freeKmLimit) * 100, 30)}%` }} />}
                </div>
              </div>
              {overageKm > 0 && (
                <div className="rt-overage-box">
                  <Icon name="alert" size={20} color="#BA1A1A" />
                  <div>
                    <p>{overageKm} Extra Kilometers Detected</p>
                    <span>Unlimited km policy — shown for reference only, not charged.</span>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Fuel level — hidden for now, kept for later */}
          {SHOW_FUEL_INSPECTION && (
            <section className="pk-card">
              <div className="pk-step-head">
                <div className="pk-step-head__left">
                  <span className="pk-step-num">
                    <Icon name="fuel" size={16} />
                  </span>
                  <div>
                    <h2>Fuel Level Inspection</h2>
                    <p className="pk-step-desc">Compare pickup fuel state against the return reading</p>
                  </div>
                </div>
              </div>
              <div className="rt-fuel-grid">
                <div className="rt-fuel-gauge">
                  <span className="rt-fuel-gauge__value">{fuelPercent}%</span>
                  <span className="rt-fuel-gauge__label">Returned Fuel</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={fuelPercent}
                    onChange={(e) => setFuelPercent(Number(e.target.value))}
                    className="rt-fuel-slider"
                  />
                  <div className="rt-fuel-gauge__ticks">
                    <span>E</span>
                    <span>1/2</span>
                    <span>F</span>
                  </div>
                </div>
                <div className="rt-fuel-details">
                  <div className="rt-fuel-row">
                    <span>
                      <span className="rt-fuel-dot rt-fuel-dot--good" />
                      Pickup Tank Status
                    </span>
                    <strong>{pickupFuelPercent}%</strong>
                  </div>
                  <div className="rt-fuel-row">
                    <span>
                      <span className="rt-fuel-dot rt-fuel-dot--primary" />
                      Return Tank Status
                    </span>
                    <strong>{fuelPercent}%</strong>
                  </div>
                  <div className="rt-fuel-row rt-fuel-row--total">
                    <span>Fuel Shortfall Recovery</span>
                    <div>
                      <strong>{fuelShortfallPercent}%</strong>
                      <span>{fuelFee > 0 ? `₹${fuelFee}.00 auto-appended` : "No charge"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="pk-col-right">
          <section className="pk-card pk-summary-card">
            <div className="rt-vehicle-summary">
              <div className="rt-vehicle-summary__top">
                <Icon name="twoWheeler" size={20} color="#3f58b2" />
                <div>
                  <span>Scooter Inventory</span>
                  <strong>{vehicleName}</strong>
                </div>
                <span className="rt-plate">{plate}</span>
              </div>
              <span className="rt-vehicle-summary__spec">{vehicleSpec}</span>
            </div>

            <div className="pk-summary-renter">
              <div className="pk-summary-avatar">
                <Icon name="user" size={18} color="#0034A8" />
              </div>
              <div>
                <span className="pk-summary-renter__name">{renter}</span>
                <span className="pk-summary-renter__phone">{phone}</span>
              </div>
            </div>

            {SHOW_CHECKLIST && (
              <>
                <div className="rt-checklist-head">
                  <span>Physical Inspection</span>
                  <span className={allChecked ? "rt-checklist-head__status rt-checklist-head__status--good" : "rt-checklist-head__status"}>
                    <Icon name={allChecked ? "checkCircle" : "clock"} size={13} />
                    {checkedCount}/{CHECKLIST_ITEMS.length} Passed
                  </span>
                </div>
                <div className="rt-checklist">
                  {CHECKLIST_ITEMS.map((item, i) => (
                    <label className="rt-checklist-row" key={item.key}>
                      <input type="checkbox" checked={checklist[i]} onChange={() => toggleCheck(i)} />
                      <div>
                        <span>{item.label}</span>
                        <span>{item.note}</span>
                      </div>
                      {checklist[i] && <Icon name="check" size={16} color="#004C1D" />}
                    </label>
                  ))}
                </div>
              </>
            )}

            {!canContinue && <p className="pk-summary-note">Complete the checklist and confirm KM/speedometer to continue.</p>}
          </section>
        </div>
      </div>

      <div className="pk-sticky-bar">
        <div className="pk-sticky-bar__left">
          <span className="pk-sticky-bar__label">RETURN INSPECTION</span>
          <span className="pk-sticky-bar__title">
            {SHOW_CHECKLIST || SHOW_SPEEDOMETER_CAPTURE
              ? `${checkedCount + (speedoCaptured ? 1 : 0)} of ${CHECKLIST_ITEMS.length + 1} checks complete`
              : "Ready to close out"}
          </span>
        </div>
        <div className="pk-sticky-bar__actions">
          <Link className="pk-back-btn" to={`/shop/bookings/${bookingId}`} state={{ status: "Active" }}>
            <Icon name="chevronLeft" size={16} />
            Back
          </Link>
          <button className="pk-complete-btn" disabled={!canContinue} onClick={handleContinue}>
            Continue to Extra Payment
            <Icon name="arrowRight" size={18} color="#FFFFFF" />
          </button>
        </div>
      </div>
    </div>
  );
}
