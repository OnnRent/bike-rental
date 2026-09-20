import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Icon } from "../../components/Icon";
import "../../styles/shop-pickup-inspection.css";

// Dummy — mirrors the fixed booking record used on the detail page.
const BOOKING = {
  renter: "Kurnia Lee",
  phone: "+91 98234 11092",
  vehicle: "Honda Activa 6G (DLX)",
  vehicleSpec: "110cc • Automatic Petrol",
  registeredPlate: "GA 07 AB 2026",
  dlNumber: "GA04 20230004521",
};

const INITIAL_PHOTOS = [
  { key: "front", label: "Front Angle", captured: true },
  { key: "back", label: "Back Angle", captured: true },
  { key: "left", label: "Left Flank", captured: true },
  { key: "right", label: "Right Flank", captured: false },
];

export default function ShopPickupInspection() {
  const navigate = useNavigate();
  const { bookingId } = useParams();

  const [timestamp, setTimestamp] = useState("24 Oct 2026, 09:15 AM");
  const [photos, setPhotos] = useState(INITIAL_PHOTOS);
  const [speedoCaptured, setSpeedoCaptured] = useState(true);
  const [startKm, setStartKm] = useState("14,210 km");
  const [plateCaptured, setPlateCaptured] = useState(true);
  const [plateInput, setPlateInput] = useState(BOOKING.registeredPlate);
  const [licenseVerified, setLicenseVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const capturedCount = photos.filter((p) => p.captured).length;
  const plateMatches = plateInput.trim().toUpperCase() === BOOKING.registeredPlate.toUpperCase();
  const allReady = capturedCount === photos.length && speedoCaptured && plateCaptured && plateMatches && licenseVerified;

  function capturePhoto(key) {
    setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, captured: true } : p)));
  }
  function retakePhoto(key) {
    setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, captured: false } : p)));
  }

  function handleComplete() {
    if (!allReady) return;
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setDone(true);
      setTimeout(() => navigate("/shop/bookings"), 1200);
    }, 500);
  }

  const progressSteps = useMemo(
    () => [
      { label: "Driving License Verified", done: licenseVerified },
      { label: "Handover Timestamp", done: Boolean(timestamp) },
      { label: `Vehicle Photos (${capturedCount}/4)`, done: capturedCount === 4 },
      { label: "Speedometer & Departure KM", done: speedoCaptured },
      { label: "Number Plate Verification", done: plateCaptured && plateMatches },
    ],
    [licenseVerified, timestamp, capturedCount, speedoCaptured, plateCaptured, plateMatches],
  );

  return (
    <div className="pk-page">
      <div className="pk-breadcrumb">
        <Link to="/shop/bookings">Bookings</Link>
        <Icon name="chevronRight" size={14} />
        <Link to={`/shop/bookings/${bookingId}`} className="pk-breadcrumb__chip">
          #{bookingId} ({BOOKING.renter})
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="pk-breadcrumb__current">Pickup Hand-over</span>
      </div>

      <div className="pk-header">
        <div className="pk-header__left">
          <div className="pk-header__icon">
            <Icon name="key" size={22} color="#FFFFFF" />
          </div>
          <div>
            <h1>Vehicle Hand-Over &amp; Departure Inspection</h1>
            <p>Complete initial physical inspection checklist and confirm customer identity protocol</p>
          </div>
        </div>
        <div className="pk-header__status">
          <span className="pk-live-dot" />
          Depot Active • Ready for Release
        </div>
      </div>

      <div className="pk-grid">
        <div className="pk-col-left">
          {/* Step 1 */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">1</span>
                <h2>Handover Timestamp &amp; Vehicle Context</h2>
              </div>
              <span className="pk-required">Required Field</span>
            </div>
            <div className="pk-step1-grid">
              <div className="pk-field">
                <label>Departure Timestamp</label>
                <div className="pk-input-wrap">
                  <Icon name="clock" size={18} color="#0034A8" />
                  <input type="text" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
                </div>
                <p className="pk-hint">Auto-stamped via GPS depot check-in; manual override permitted</p>
              </div>
              <div className="pk-quick-vehicle">
                <div className="pk-quick-vehicle__thumb">
                  <Icon name="twoWheeler" size={26} color="#3f58b2" />
                </div>
                <div className="pk-quick-vehicle__body">
                  <span className="pk-quick-vehicle__name">{BOOKING.vehicle}</span>
                  <span className="pk-quick-vehicle__spec">{BOOKING.vehicleSpec}</span>
                  <span className="pk-quick-vehicle__ready">
                    <Icon name="checkCircle" size={13} />
                    Pre-cleaned &amp; Tank 100%
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Step 2 */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">2</span>
                <div>
                  <h2>Vehicle Photos Capture Grid</h2>
                  <p className="pk-step-desc">All 4 quadrant photos are time-stamped &amp; signed for liability protection</p>
                </div>
              </div>
              <span className="pk-progress-badge">{capturedCount}/4 Captured</span>
            </div>
            <div className="pk-photo-grid">
              {photos.map((p) =>
                p.captured ? (
                  <div className="pk-photo-slot pk-photo-slot--done" key={p.key}>
                    <div className="pk-photo-slot__preview">
                      <Icon name="twoWheeler" size={28} color="#869efd" />
                      <span className="pk-photo-slot__check">
                        <Icon name="check" size={12} color="#FFFFFF" />
                      </span>
                    </div>
                    <div className="pk-photo-slot__footer">
                      <span>{p.label}</span>
                      <button title="Retake" onClick={() => retakePhoto(p.key)}>
                        <Icon name="refresh" size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="pk-photo-slot pk-photo-slot--empty" key={p.key} onClick={() => capturePhoto(p.key)}>
                    <span className="pk-photo-slot__camera">
                      <Icon name="camera" size={22} color="#0034A8" />
                    </span>
                    <span className="pk-photo-slot__label">{p.label}</span>
                    <span className="pk-photo-slot__cta">Click to Snap</span>
                  </button>
                ),
              )}
            </div>
          </section>

          {/* Step 3 */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">3</span>
                <div>
                  <h2>Speedometer Photo &amp; Departure KM</h2>
                  <p className="pk-step-desc">Accurate departure kilometer is used for fair usage policy</p>
                </div>
              </div>
              <Icon name="gauge" size={20} color="#747686" />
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
                  <span className="pk-capture-box__cta">Tap to capture</span>
                )}
              </button>
              <div className="pk-field">
                <label className="pk-field__label-row">
                  <span>Start Odometer KM</span>
                  <span className="pk-ocr-badge">OCR Match: 99.4%</span>
                </label>
                <div className="pk-input-wrap">
                  <Icon name="send" size={16} color="#0034A8" />
                  <input type="text" value={startKm} onChange={(e) => setStartKm(e.target.value)} />
                  <button className="pk-recalibrate-btn" type="button" onClick={() => setStartKm("14,210 km")}>
                    Recalibrate
                  </button>
                </div>
                <p className="pk-hint">
                  <Icon name="alert" size={13} color="#747686" />
                  Verify against physical dash before customer departure
                </p>
              </div>
            </div>
          </section>

          {/* Step 4 */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">4</span>
                <div>
                  <h2>Number Plate Verification</h2>
                  <p className="pk-step-desc">Confirm the physical plate matches the registered booking record</p>
                </div>
              </div>
            </div>
            <div className="pk-step3-grid">
              <button
                className={plateCaptured ? "pk-capture-box pk-capture-box--done" : "pk-capture-box"}
                onClick={() => setPlateCaptured((v) => !v)}
              >
                <Icon name="badge" size={26} color={plateCaptured ? "#869efd" : "#0034A8"} />
                {plateCaptured ? (
                  <span className="pk-capture-box__badge">
                    <Icon name="checkCircle" size={12} />
                    Plate Photo Captured
                  </span>
                ) : (
                  <span className="pk-capture-box__cta">Tap to capture</span>
                )}
              </button>
              <div className="pk-field">
                <label>Number Plate (as read on vehicle)</label>
                <div className="pk-input-wrap">
                  <Icon name="badge" size={16} color="#0034A8" />
                  <input type="text" value={plateInput} onChange={(e) => setPlateInput(e.target.value)} />
                </div>
                {plateMatches ? (
                  <p className="pk-hint pk-hint--good">
                    <Icon name="checkCircle" size={13} color="#004C1D" />
                    Matches Booking Record ({BOOKING.registeredPlate})
                  </p>
                ) : (
                  <p className="pk-hint pk-hint--error">
                    <Icon name="alert" size={13} color="#BA1A1A" />
                    Doesn't match booking record ({BOOKING.registeredPlate}) — recheck plate
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="pk-col-right">
          <section className="pk-card pk-summary-card">
            <h2 className="pk-summary-title">Pre-Departure Summary</h2>

            <div className="pk-summary-renter">
              <div className="pk-summary-avatar">
                <Icon name="user" size={18} color="#0034A8" />
              </div>
              <div>
                <span className="pk-summary-renter__name">{BOOKING.renter}</span>
                <span className="pk-summary-renter__phone">{BOOKING.phone}</span>
              </div>
            </div>

            <div className={licenseVerified ? "pk-license pk-license--verified" : "pk-license pk-license--pending"}>
              <div className="pk-license__top">
                <span className="pk-license__icon">
                  <Icon name="badge" size={18} color={licenseVerified ? "#004C1D" : "#BA1A1A"} />
                </span>
                <div className="pk-license__body">
                  <span className="pk-license__title">Driving License</span>
                  <span className="pk-license__dl">{BOOKING.dlNumber}</span>
                </div>
                <span className="pk-license__status">
                  <Icon name={licenseVerified ? "checkCircle" : "alert"} size={14} />
                  {licenseVerified ? "Verified" : "Not Verified"}
                </span>
              </div>
              {licenseVerified ? (
                <p className="pk-license__note pk-license__note--good">
                  <Icon name="checkCircle" size={13} />
                  Physically inspected and confirmed to match the renter's identity.
                </p>
              ) : (
                <>
                  <p className="pk-license__note">Physically inspect the original DL against the booking record before proceeding.</p>
                  <button className="pk-license__verify-btn" onClick={() => setLicenseVerified(true)}>
                    <Icon name="checkCircle" size={15} color="#FFFFFF" />
                    Mark License as Verified
                  </button>
                </>
              )}
            </div>

            <div className="pk-summary-vehicle">
              <Icon name="twoWheeler" size={18} color="#3f58b2" />
              <div>
                <span className="pk-summary-vehicle__name">{BOOKING.vehicle}</span>
                <span className="pk-summary-vehicle__plate">{BOOKING.registeredPlate}</span>
              </div>
            </div>

            <div className="pk-progress-list">
              {progressSteps.map((s) => (
                <div className={s.done ? "pk-progress-row pk-progress-row--done" : "pk-progress-row"} key={s.label}>
                  <span className="pk-progress-row__icon">
                    <Icon name={s.done ? "checkCircle" : "clock"} size={16} />
                  </span>
                  {s.label}
                </div>
              ))}
            </div>

            {!allReady && <p className="pk-summary-note">Complete every step to release the vehicle to the rider.</p>}
          </section>
        </div>
      </div>

      <div className="pk-sticky-bar">
        <div className="pk-sticky-bar__left">
          <span className="pk-sticky-bar__label">HANDOVER PROGRESS</span>
          <span className="pk-sticky-bar__title">
            {progressSteps.filter((s) => s.done).length} of {progressSteps.length} steps complete
          </span>
        </div>
        <div className="pk-sticky-bar__actions">
          <Link className="pk-back-btn" to={`/shop/bookings/${bookingId}`}>
            <Icon name="chevronLeft" size={16} />
            Back
          </Link>
          <button className="pk-complete-btn" disabled={!allReady || submitting} onClick={handleComplete}>
            <Icon name="checkCircle" size={18} color="#FFFFFF" />
            {submitting ? "Releasing..." : "Complete Handover & Release Vehicle"}
          </button>
        </div>
      </div>

      {done && (
        <div className="pk-success-overlay">
          <div className="pk-success-card">
            <div className="pk-success-icon">
              <Icon name="checkCircle" size={32} color="#004C1D" />
            </div>
            <h2>Vehicle Released</h2>
            <p>Handover complete. Redirecting to bookings…</p>
          </div>
        </div>
      )}
    </div>
  );
}
