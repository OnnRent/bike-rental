import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import "../../styles/shop-pickup-inspection.css";

// Photo capture isn't wired up yet (no S3 presigned-upload pipeline in place)
// — hidden for now, not deleted. Flip this back on once that's built; the
// INITIAL_PHOTOS state and capture/retake handlers below are kept as-is.
const SHOW_PHOTO_CAPTURE = false;

// Departure odometer reading — hidden for now, not deleted. odometerIn still
// gets sent to the API (as 0) so the pickup can complete; flip this back on
// once we want shop owners entering it again.
const SHOW_ODOMETER_CAPTURE = false;

const INITIAL_PHOTOS = [
  { key: "front", label: "Front Angle", captured: true },
  { key: "back", label: "Back Angle", captured: true },
  { key: "left", label: "Left Flank", captured: true },
  { key: "right", label: "Right Flank", captured: false },
];

export default function ShopPickupInspection() {
  const navigate = useNavigate();
  const { bookingId } = useParams();
  const token = localStorage.getItem("accessToken");

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [photos, setPhotos] = useState(INITIAL_PHOTOS);
  const [odometerIn, setOdometerIn] = useState("");
  const [plateInput, setPlateInput] = useState("");
  const [licenseVerified, setLicenseVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    apiFetch(`/bookings/${bookingId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (!cancelled) setBooking(data);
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

  const capturedCount = photos.filter((p) => p.captured).length;
  const odometerRequirementMet = !SHOW_ODOMETER_CAPTURE || (Boolean(odometerIn) && Number(odometerIn) >= 0);
  const allReady = odometerRequirementMet && plateInput.trim().length > 0 && licenseVerified;

  function capturePhoto(key) {
    setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, captured: true } : p)));
  }
  function retakePhoto(key) {
    setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, captured: false } : p)));
  }

  async function handleComplete() {
    if (!allReady) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await apiFetch(`/bookings/${bookingId}/pickup`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          odometerIn: SHOW_ODOMETER_CAPTURE ? Number(odometerIn) : 0,
          plateVerified: plateInput.trim(),
          licenseVerified,
        }),
      });
      setBooking(updated);
      setDone(true);
      setTimeout(() => navigate("/shop/bookings"), 1200);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const progressSteps = useMemo(
    () =>
      [
        { label: "Driving License Verified", done: licenseVerified },
        SHOW_ODOMETER_CAPTURE ? { label: "Departure Odometer Reading", done: Boolean(odometerIn) } : null,
        { label: "Number Plate Entered", done: plateInput.trim().length > 0 },
      ].filter(Boolean),
    [licenseVerified, odometerIn, plateInput],
  );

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
  const dlNumber = booking.userId?.dlNumber || null;
  const dlVerifiedOnFile = Boolean(booking.userId?.dlVerified);

  return (
    <div className="pk-page">
      <div className="pk-breadcrumb">
        <Link to="/shop/bookings">Bookings</Link>
        <Icon name="chevronRight" size={14} />
        <Link to={`/shop/bookings/${bookingId}`} className="pk-breadcrumb__chip">
          #{bookingId.slice(-6).toUpperCase()} ({renter})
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
                <h2>Vehicle Context</h2>
              </div>
              <span className="pk-required">Required Field</span>
            </div>
            <div className="pk-step1-grid">
              <div className="pk-quick-vehicle">
                <div className="pk-quick-vehicle__thumb">
                  <Icon name="twoWheeler" size={26} color="#3f58b2" />
                </div>
                <div className="pk-quick-vehicle__body">
                  <span className="pk-quick-vehicle__name">{vehicleName}</span>
                  <span className="pk-quick-vehicle__spec">{vehicleSpec}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Photo capture — hidden for now, kept for later */}
          {SHOW_PHOTO_CAPTURE && (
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
          )}

          {/* Step 2 — hidden for now, kept for later */}
          {SHOW_ODOMETER_CAPTURE && (
            <section className="pk-card">
              <div className="pk-step-head">
                <div className="pk-step-head__left">
                  <span className="pk-step-num">2</span>
                  <div>
                    <h2>Departure Odometer Reading</h2>
                    <p className="pk-step-desc">Accurate departure kilometer is used for fair usage policy</p>
                  </div>
                </div>
                <Icon name="gauge" size={20} color="#747686" />
              </div>
              <div className="pk-field">
                <label>Start Odometer KM</label>
                <div className="pk-input-wrap">
                  <Icon name="send" size={16} color="#0034A8" />
                  <input type="number" min="0" placeholder="Enter reading from the dash" value={odometerIn} onChange={(e) => setOdometerIn(e.target.value)} />
                </div>
                <p className="pk-hint">
                  <Icon name="alert" size={13} color="#747686" />
                  Read directly off the physical dash before customer departure
                </p>
              </div>
            </section>
          )}

          {/* Step 3 */}
          <section className="pk-card">
            <div className="pk-step-head">
              <div className="pk-step-head__left">
                <span className="pk-step-num">{SHOW_ODOMETER_CAPTURE ? 3 : 2}</span>
                <div>
                  <h2>Number Plate</h2>
                  <p className="pk-step-desc">Enter the plate as read on the physical vehicle</p>
                </div>
              </div>
            </div>
            <div className="pk-field">
              <label>Number Plate (as read on vehicle)</label>
              <div className="pk-input-wrap">
                <Icon name="badge" size={16} color="#0034A8" />
                <input type="text" placeholder="e.g. GA 07 AB 2026" value={plateInput} onChange={(e) => setPlateInput(e.target.value)} />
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
                <span className="pk-summary-renter__name">{renter}</span>
                <span className="pk-summary-renter__phone">{phone}</span>
              </div>
            </div>

            <div className={licenseVerified ? "pk-license pk-license--verified" : "pk-license pk-license--pending"}>
              <div className="pk-license__top">
                <span className="pk-license__icon">
                  <Icon name="badge" size={18} color={licenseVerified ? "#004C1D" : "#BA1A1A"} />
                </span>
                <div className="pk-license__body">
                  <span className="pk-license__title">Driving License</span>
                  <span className="pk-license__dl">{dlNumber || "Not on file"}</span>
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
                  <p className="pk-license__note">
                    {dlVerifiedOnFile
                      ? "DigiLocker-verified on file — still confirm the physical DL matches before proceeding."
                      : "Not verified via DigiLocker — physically inspect the original DL against the renter's identity before proceeding."}
                  </p>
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
                <span className="pk-summary-vehicle__name">{vehicleName}</span>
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
            {submitError && <p className="pk-summary-note" style={{ color: "#ba1a1a" }}>{submitError}</p>}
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
