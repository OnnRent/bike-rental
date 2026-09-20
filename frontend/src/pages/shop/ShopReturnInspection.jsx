import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Icon } from "../../components/Icon";
import "../../styles/shop-pickup-inspection.css";
import "../../styles/shop-return-flow.css";

const BOOKING = {
  renter: "Kurnia Lee",
  phone: "+91 98234 11092",
  vehicle: "Honda Activa 6G",
  vehicleSpec: "109.51cc • CVT Automatic • 2023",
  plate: "GA 07 AB 2026",
  startKm: 14210,
  scheduledDropoff: "26 Oct 2026, 10:00 AM",
  freeKmLimit: 250,
  overageRatePerKm: 8,
  pickupFuelPercent: 100,
  fuelRatePerPercent: 6.33,
  tankNote: "5.3L tank",
  // Unlimited km / no fuel charge policy: dailyRate + extraHourRate drive the
  // late-return charge only (see LATE_GRACE_HOURS below).
  dailyRate: 450,
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Delay past the scheduled drop-off is charged per hour up to this many
// hours; beyond it, a full extra day is charged instead of stacking hours.
const LATE_GRACE_HOURS = 3;
const EXTRA_HOUR_RATE = Math.round(BOOKING.dailyRate / 24);

// Parses the "26 Oct 2026, 10:00 AM" display format used by both the
// scheduled drop-off and the editable check-in timestamp, so lateness can be
// computed from whatever the shop owner has on screen (including manual
// dispute-resolution edits to the timestamp field).
function parseDisplayDateTime(str) {
  const m = String(str || "").match(/^(\d{1,2}) (\w{3}) (\d{4}), (\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!m) return null;
  const [, d, mon, y, h, min, period] = m;
  const monthIdx = MONTHS.indexOf(mon);
  if (monthIdx === -1) return null;
  let hour24 = Number(h) % 12;
  if (period === "PM") hour24 += 12;
  return new Date(Number(y), monthIdx, Number(d), hour24, Number(min));
}

const CHECKLIST_ITEMS = [
  { key: "body", label: "Physical Body Inspection", note: "No new scratches or dents noted" },
  { key: "helmets", label: "Helmets Returned (2/2)", note: "Main rider + Pillion ISI marked helmets" },
  { key: "keys", label: "Physical Key & RC Pouch", note: "Ignition key + Insurance document card" },
  { key: "toll", label: "Challan & Toll Geofence Check", note: "0 active traffic penalties reported" },
];

export default function ShopReturnInspection() {
  const navigate = useNavigate();
  const { bookingId } = useParams();

  const [timestamp, setTimestamp] = useState("26 Oct 2026, 09:30 AM");
  const [speedoCaptured, setSpeedoCaptured] = useState(true);
  const [endKm, setEndKm] = useState("14480");
  const [fuelPercent, setFuelPercent] = useState(85);
  const [checklist, setChecklist] = useState(CHECKLIST_ITEMS.map(() => true));

  const allChecked = checklist.every(Boolean);
  const checkedCount = checklist.filter(Boolean).length;

  function toggleCheck(i) {
    setChecklist((c) => c.map((v, idx) => (idx === i ? !v : v)));
  }

  const kmTraveled = Math.max(0, Number(endKm) - BOOKING.startKm) || 0;
  const overageKm = Math.max(0, kmTraveled - BOOKING.freeKmLimit);
  // Unlimited km on every plan — overage is still shown for the shop owner's
  // reference, but it's never charged.
  const overageFee = 0;
  const utilizationPercent = Math.min(Math.round((kmTraveled / BOOKING.freeKmLimit) * 100), 999);

  const fuelShortfallPercent = Math.max(0, BOOKING.pickupFuelPercent - fuelPercent);
  // No fuel charge — shortfall is still shown for reference, never charged.
  const fuelFee = 0;

  // Late-return charge: on time or within LATE_GRACE_HOURS -> hourly rate;
  // beyond that -> a full extra day instead of stacking hourly charges.
  const scheduledDate = parseDisplayDateTime(BOOKING.scheduledDropoff);
  const actualDate = parseDisplayDateTime(timestamp);
  const lateMs = scheduledDate && actualDate ? actualDate - scheduledDate : 0;
  const lateHours = Math.max(0, lateMs / (1000 * 60 * 60));
  const isOverGrace = lateHours > LATE_GRACE_HOURS;
  const lateHoursBilled = isOverGrace ? 0 : Math.ceil(lateHours);
  const lateFee = isOverGrace ? BOOKING.dailyRate : lateHoursBilled * EXTRA_HOUR_RATE;
  const lateStatusLabel = isOverGrace
    ? `${lateHours.toFixed(1)} hrs late — full day charged`
    : lateHours > 0
      ? `${lateHours.toFixed(1)} hrs late — hourly charge`
      : "Within Grace Window";

  const canContinue = Number(endKm) > BOOKING.startKm && speedoCaptured && allChecked;

  function handleContinue() {
    if (!canContinue) return;
    navigate(`/shop/bookings/${bookingId}/return/settlement`, {
      state: {
        endKm: Number(endKm),
        overageKm,
        overageFee,
        fuelShortfallPercent,
        fuelFee,
        timestamp,
        lateHours,
        lateFee,
        lateStatusLabel,
      },
    });
  }

  return (
    <div className="pk-page">
      <div className="pk-breadcrumb">
        <Link to="/shop/bookings">Bookings</Link>
        <Icon name="chevronRight" size={14} />
        <Link to={`/shop/bookings/${bookingId}`} state={{ status: "Active" }} className="pk-breadcrumb__chip">
          #{bookingId} ({BOOKING.renter})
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
            <p>Verify odometer, fuel level, and physical condition before closing this rental</p>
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
                  <input type="text" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
                </div>
                <p className="pk-hint">Editable for manual dispute resolution</p>
              </div>
              <div className="rt-schedule-box">
                <div>
                  <span>Scheduled Drop-off</span>
                  <span>{BOOKING.scheduledDropoff}</span>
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

          {/* Speedometer & end KM */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">
                  <Icon name="gauge" size={16} />
                </span>
                <div>
                  <h2>Speedometer &amp; Digital OCR</h2>
                  <p className="pk-step-desc">Capture the dashboard odometer reading for verification</p>
                </div>
              </div>
              <span className="pk-progress-badge">OCR Confidence 99.4%</span>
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
                    Dash Captured
                  </span>
                ) : (
                  <span className="pk-capture-box__cta">Tap to capture</span>
                )}
              </button>
              <div className="pk-field">
                <label className="pk-field__label-row">
                  <span>End KM (Manual / Scanner)</span>
                  <span className="pk-ocr-badge">OCR: {endKm}</span>
                </label>
                <div className="pk-input-wrap">
                  <Icon name="send" size={16} color="#0034A8" />
                  <input type="number" value={endKm} onChange={(e) => setEndKm(e.target.value)} />
                </div>
                <p className="pk-hint">Synced with scooter BLE dongle hardware; validated against rental start reading</p>
              </div>
            </div>
          </section>

          {/* Mileage summary */}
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
                <strong>{BOOKING.startKm.toLocaleString("en-IN")} km</strong>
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
                <strong>{BOOKING.freeKmLimit} km</strong>
              </div>
            </div>
            <div className="rt-bar-block">
              <div className="rt-bar-block__top">
                <span>
                  Allowance Utilization ({kmTraveled} / {BOOKING.freeKmLimit} km)
                </span>
                <span className={overageKm > 0 ? "rt-bar-block__pct rt-bar-block__pct--error" : "rt-bar-block__pct"}>{utilizationPercent}% of Cap</span>
              </div>
              <div className="rt-bar">
                <div className="rt-bar__fill" style={{ width: `${Math.min((kmTraveled / BOOKING.freeKmLimit) * 100, 100)}%` }} />
                {overageKm > 0 && <div className="rt-bar__over" style={{ width: `${Math.min((overageKm / BOOKING.freeKmLimit) * 100, 30)}%` }} />}
              </div>
            </div>
            {overageKm > 0 && (
              <div className="rt-overage-box">
                <Icon name="alert" size={20} color="#BA1A1A" />
                <div>
                  <p>{overageKm} Extra Kilometers Detected</p>
                  <span>
                    Overage rate is ₹{BOOKING.overageRatePerKm}/km. Total excess distance fee: ₹{overageFee}.00
                  </span>
                </div>
                <strong>+₹{overageFee}.00</strong>
              </div>
            )}
          </section>

          {/* Fuel level */}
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
                  <strong>{BOOKING.pickupFuelPercent}% (Full Tank)</strong>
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
        </div>

        <div className="pk-col-right">
          <section className="pk-card pk-summary-card">
            <div className="rt-vehicle-summary">
              <div className="rt-vehicle-summary__top">
                <Icon name="twoWheeler" size={20} color="#3f58b2" />
                <div>
                  <span>Scooter Inventory</span>
                  <strong>{BOOKING.vehicle}</strong>
                </div>
                <span className="rt-plate">{BOOKING.plate}</span>
              </div>
              <span className="rt-vehicle-summary__spec">{BOOKING.vehicleSpec}</span>
            </div>

            <div className="pk-summary-renter">
              <div className="pk-summary-avatar">
                <Icon name="user" size={18} color="#0034A8" />
              </div>
              <div>
                <span className="pk-summary-renter__name">{BOOKING.renter}</span>
                <span className="pk-summary-renter__phone">{BOOKING.phone}</span>
              </div>
            </div>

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

            {!canContinue && <p className="pk-summary-note">Complete the checklist and confirm KM/speedometer to continue.</p>}
          </section>
        </div>
      </div>

      <div className="pk-sticky-bar">
        <div className="pk-sticky-bar__left">
          <span className="pk-sticky-bar__label">RETURN INSPECTION</span>
          <span className="pk-sticky-bar__title">{checkedCount + (speedoCaptured ? 1 : 0)} of {CHECKLIST_ITEMS.length + 1} checks complete</span>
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
