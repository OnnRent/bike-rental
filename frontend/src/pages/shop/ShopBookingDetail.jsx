import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import "../../styles/shop-booking-detail.css";

// Which flow this booking is in, driven by the booking's real status once
// loaded (falling back to the list's nav-state hint while loading).
function flowFor(status) {
  if (status === "Active" || status === "Due Return") return "return";
  if (status === "Completed") return "completed";
  return "pickup";
}

const STATUS_LABEL = {
  Confirmed: "Confirmed · Ready for Pickup",
  Active: "Active · Vehicle With Renter",
  "Due Return": "Due Return · Awaiting Drop-off",
  Completed: "Completed · Returned",
};

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

// Maps a raw Booking document to the display statuses this page (and the
// list it's linked from) use — same rule as ShopBookings.jsx's toRow().
function displayStatusFor(b) {
  if (!b) return "Confirmed";
  if (b.status === "active") {
    const overdue = new Date(b.returnAt) < new Date();
    const dueToday = new Date(b.returnAt).toDateString() === new Date().toDateString();
    return overdue || dueToday ? "Due Return" : "Active";
  }
  if (b.status === "completed") return "Completed";
  return "Confirmed";
}

const CHECKLIST_ITEMS = [
  "Physical Driving Licence inspected and matches UID",
  "2× ISI Helmets provided and secured in boot",
  "Full fuel tank (5.3L) confirmed on dashboard",
];

export default function ShopBookingDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { bookingId } = useParams();
  const token = localStorage.getItem("accessToken");

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [checked, setChecked] = useState(CHECKLIST_ITEMS.map(() => true));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiFetch(`/bookings/${bookingId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (!cancelled) setBooking(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, token]);

  const status = booking ? displayStatusFor(booking) : location.state?.status || "Confirmed";
  const flow = flowFor(status);

  const allChecked = checked.every(Boolean);

  function toggleCheck(i) {
    setChecked((c) => c.map((v, idx) => (idx === i ? !v : v)));
  }

  function proceedToInspection() {
    setModalOpen(false);
    navigate(`/shop/bookings/${bookingId}/pickup`);
  }

  if (loading) {
    return (
      <div className="bd-page">
        <div className="bd-card">Loading booking...</div>
      </div>
    );
  }
  if (error || !booking) {
    return (
      <div className="bd-page">
        <div className="bd-card">{error || "Booking not found"}</div>
      </div>
    );
  }

  const bookingRef = booking._id.slice(-6).toUpperCase();
  const durationDays = Math.max(1, Math.round((new Date(booking.returnAt) - new Date(booking.pickupAt)) / (1000 * 60 * 60 * 24)));
  const shopPlace = `${booking.shopSnapshot?.shopName || ""} · ${booking.shopSnapshot?.city || ""}, ${booking.shopSnapshot?.state || ""}`;
  const paid = booking.payment?.status === "paid";
  const charges = [{ label: `Base Rental (${durationDays} day${durationDays > 1 ? "s" : ""} @ ₹${booking.pricing.dailyRate})`, value: `₹${booking.pricing.estimatedAmount.toLocaleString("en-IN")}` }];
  if (booking.return?.charges?.length) {
    for (const c of booking.return.charges) {
      charges.push({ label: c.label, value: `₹${c.amount.toLocaleString("en-IN")}`, tone: c.amount === 0 ? "good" : undefined });
    }
  }
  const totalPaid = booking.pricing.estimatedAmount + (booking.return?.extraPaymentTotal || 0);
  const paidVia = paid
    ? `Online${booking.payment?.reference ? ` · Ref: #${booking.payment.reference}` : ""}`
    : booking.payment?.method === "cash"
      ? "Cash collected at pickup"
      : "Payment pending";
  // BOOKING keeps the mock's shape for the JSX below, backed by real fields.
  const BOOKING = {
    renter: booking.userSnapshot?.name || "—",
    verified: Boolean(booking.pickup?.licenseVerified),
    uid: bookingRef,
    phone: booking.userSnapshot?.phone || "—",
    email: null,
    createdAt: formatWindow(booking.createdAt),
    vehicle: booking.vehicleSnapshot?.name || "—",
    rate: `₹${booking.pricing.dailyRate}/day`,
    displacement: booking.vehicleSnapshot?.spec || "—",
    transmission: booking.vehicleSnapshot?.transmission || "—",
    fuelOdo: booking.pickup?.odometerIn ? `${booking.pickup.fuelInPercent ?? "—"}% fuel · ${booking.pickup.odometerIn.toLocaleString("en-IN")} km` : "Not yet recorded",
    pickup: {
      scheduled: formatWindow(booking.pickupAt),
      odometerIn: booking.pickup?.odometerIn ? `${booking.pickup.odometerIn.toLocaleString("en-IN")} km` : "Pending",
      plate: booking.vehicleSnapshot?.plate || "Assigned at pickup",
    },
    dropoff: { scheduled: formatWindow(booking.returnAt) },
    location: shopPlace,
    scheduleFrom: { date: formatWindow(booking.pickupAt), place: shopPlace },
    scheduleTo: { date: formatWindow(booking.returnAt), place: shopPlace },
    durationLabel: `${durationDays} Day${durationDays > 1 ? "s" : ""} Total`,
    charges,
    totalPaid: `₹${totalPaid.toLocaleString("en-IN")}`,
    paidVia,
    deposit: `₹${(booking.pricing.deposit || 0).toLocaleString("en-IN")}`,
    odometerOut: booking.return?.odometerOut ? `${booking.return.odometerOut.toLocaleString("en-IN")} km` : "Pending check",
    extraFees: `₹${(booking.return?.extraPaymentTotal || 0).toLocaleString("en-IN")}`,
  };

  return (
    <div className="bd-page">
      <nav className="bd-breadcrumb">
        <Link to="/shop/bookings">
          <Icon name="home" size={16} />
          Bookings
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="bd-breadcrumb__current">
          Booking #{bookingRef} ({BOOKING.renter})
        </span>
        <Icon name="chevronRight" size={14} />
        <span className="bd-breadcrumb__active">Details</span>
      </nav>

      <div className="bd-header-bar">
        <div className="bd-header-bar__left">
          <div className="bd-header-bar__id-row">
            <span className="bd-header-bar__id">#{bookingRef}</span>
            <span className="bd-header-bar__status">
              <span className="bd-header-bar__status-dot" />
              {STATUS_LABEL[status] || status}
            </span>
          </div>
          <div className="bd-header-bar__created">
            <Icon name="clock" size={16} />
            Created {BOOKING.createdAt}
          </div>
        </div>
      </div>

      <div className="bd-grid">
        <div className="bd-col-left">
          <section className="bd-card">
            <div className="bd-profile-row">
              <div className="bd-profile-avatar-wrap">
                <div className="bd-profile-avatar">
                  <Icon name="user" size={26} color="#0034A8" />
                </div>
                <span className="bd-profile-avatar__badge">
                  <Icon name="check" size={10} color="#FFFFFF" />
                </span>
              </div>
              <div className="bd-profile-info">
                <div className="bd-profile-name-row">
                  <span className="bd-profile-name">{BOOKING.renter}</span>
                  {BOOKING.verified && <span className="bd-profile-verified">Verified ✓</span>}
                </div>
                <div className="bd-profile-contact-row">
                  <span>
                    <Icon name="phone" size={14} color="#747686" />
                    {BOOKING.phone}
                  </span>
                  {BOOKING.email && (
                    <span>
                      <Icon name="mail" size={14} color="#747686" />
                      {BOOKING.email}
                    </span>
                  )}
                </div>
              </div>
              <span className="bd-profile-uid">UID: #{BOOKING.uid}</span>
            </div>
          </section>

          <section className="bd-card">
            <div className="bd-vehicle-top">
              <div>
                <span className="bd-vehicle-label">ALLOCATED VEHICLE</span>
                <h2 className="bd-vehicle-name">{BOOKING.vehicle}</h2>
              </div>
              <span className="bd-vehicle-rate">{BOOKING.rate}</span>
            </div>
            <div className="bd-vehicle-body">
              <div className="bd-vehicle-thumb">
                <Icon name="twoWheeler" size={48} color="#3f58b2" />
              </div>
              <div className="bd-vehicle-specs">
                <div className="bd-vehicle-spec">
                  <span className="bd-vehicle-spec__label">Displacement</span>
                  <span className="bd-vehicle-spec__value">{BOOKING.displacement}</span>
                </div>
                <div className="bd-vehicle-spec">
                  <span className="bd-vehicle-spec__label">Transmission</span>
                  <span className="bd-vehicle-spec__value">{BOOKING.transmission}</span>
                </div>
                <div className="bd-vehicle-spec">
                  <span className="bd-vehicle-spec__label">Fuel / Odo</span>
                  <span className="bd-vehicle-spec__value">{BOOKING.fuelOdo}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="bd-card">
            <div className="bd-log-header">
              <div className="bd-log-header__left">
                <Icon name="factCheck" size={22} color="#0034A8" />
                <span className="bd-log-title">Operational Inspection Log</span>
              </div>
              <span className="bd-log-header__step">
                {flow === "completed" ? "Both Steps Complete" : flow === "return" ? "Step 2 of 2 Pending" : "Step 1 of 2 Pending"}
              </span>
            </div>
            <div className="bd-log-grid">
              <div className={flow === "pickup" ? "bd-log-deck" : "bd-log-deck bd-log-deck--disabled"}>
                <div className="bd-log-deck__top">
                  <span className="bd-log-deck__title">
                    <span className={flow === "pickup" ? "bd-log-deck__dot bd-log-deck__dot--active" : "bd-log-deck__dot bd-log-deck__dot--done"} />
                    Pickup Protocol
                  </span>
                  <span className={flow === "pickup" ? "bd-log-deck__badge" : "bd-log-deck__badge bd-log-deck__badge--done"}>
                    {flow === "pickup" ? "In Dispatch" : "Completed"}
                  </span>
                </div>
                <div className="bd-log-deck__rows">
                  <div>
                    <span>Scheduled Time:</span>
                    <span>{BOOKING.pickup.scheduled}</span>
                  </div>
                  <div>
                    <span>Odometer In:</span>
                    <span>{BOOKING.pickup.odometerIn}</span>
                  </div>
                  <div>
                    <span>Plate Verified:</span>
                    <span>{BOOKING.pickup.plate}</span>
                  </div>
                </div>
                {flow === "pickup" ? (
                  <button className="bd-log-deck__btn" onClick={() => setModalOpen(true)}>
                    <Icon name="camera" size={16} />
                    Capture Pickup Images
                  </button>
                ) : (
                  <button className="bd-log-deck__btn bd-log-deck__btn--disabled" disabled>
                    <Icon name="checkCircle" size={16} />
                    Pickup Already Completed
                  </button>
                )}
              </div>
              <div className={flow === "return" ? "bd-log-deck" : "bd-log-deck bd-log-deck--disabled"}>
                <div className="bd-log-deck__top">
                  <span className="bd-log-deck__title">
                    <span
                      className={
                        flow === "completed"
                          ? "bd-log-deck__dot bd-log-deck__dot--done"
                          : flow === "return"
                            ? "bd-log-deck__dot bd-log-deck__dot--active"
                            : "bd-log-deck__dot"
                      }
                    />
                    Return Protocol
                  </span>
                  <span
                    className={
                      flow === "completed"
                        ? "bd-log-deck__badge bd-log-deck__badge--done"
                        : flow === "return"
                          ? "bd-log-deck__badge"
                          : "bd-log-deck__badge bd-log-deck__badge--neutral"
                    }
                  >
                    {flow === "completed" ? "Completed" : flow === "return" ? "Ready for Return" : "Awaiting Return"}
                  </span>
                </div>
                <div className="bd-log-deck__rows">
                  <div>
                    <span>Scheduled Due:</span>
                    <span>{BOOKING.dropoff.scheduled}</span>
                  </div>
                  <div>
                    <span>Odometer Out:</span>
                    <span className={flow === "completed" ? undefined : "bd-muted"}>{BOOKING.odometerOut}</span>
                  </div>
                  <div>
                    <span>Extra Fees:</span>
                    <span className="bd-muted">{BOOKING.extraFees}</span>
                  </div>
                </div>
                {flow === "return" ? (
                  <button className="bd-log-deck__btn" onClick={() => navigate(`/shop/bookings/${bookingId}/return`, { state: { status } })}>
                    <Icon name="assignmentReturn" size={16} />
                    Start Return Inspection
                  </button>
                ) : (
                  <button className="bd-log-deck__btn bd-log-deck__btn--disabled" disabled>
                    {flow === "completed" ? (
                      <>
                        <Icon name="checkCircle" size={16} />
                        Return Already Completed
                      </>
                    ) : (
                      "Return Inspection Inactive"
                    )}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="bd-col-right">
          <section className="bd-card">
            <div className="bd-telemetry-header">
              <div className="bd-telemetry-header__left">
                <Icon name="send" size={20} color="#0034A8" />
                <span className="bd-log-title">Vehicle Telemetry</span>
              </div>
              <span className="bd-live-pill bd-live-pill--muted">
                <span className="bd-live-dot bd-live-dot--muted" />
                Not Tracked
              </span>
            </div>
            <div className="bd-map">
              <div className="bd-map__top">
                <span className="bd-map__location">{BOOKING.location}</span>
              </div>
              <div className="bd-map__pin-wrap">
                <span className="bd-map__pin">
                  <Icon name="twoWheeler" size={16} color="#FFFFFF" />
                </span>
              </div>
              <div className="bd-map__coords">
                <span>Live GPS tracking isn't wired up yet</span>
              </div>
            </div>
          </section>

          <section className="bd-card">
            <div className="bd-schedule-header">
              <span className="bd-log-title">Booking Schedule</span>
              <span className="bd-schedule-header__badge">{BOOKING.durationLabel}</span>
            </div>
            <div className="bd-timeline">
              <div className="bd-timeline__line" />
              <div className="bd-timeline__point">
                <span className="bd-timeline__dot bd-timeline__dot--primary" />
                <span className="bd-timeline__label">Pickup Point</span>
                <span className="bd-timeline__date">{BOOKING.scheduleFrom.date}</span>
                <span className="bd-timeline__place">{BOOKING.scheduleFrom.place}</span>
              </div>
              <div className="bd-timeline__point">
                <span className="bd-timeline__dot" />
                <span className="bd-timeline__label">Drop-off Destination</span>
                <span className="bd-timeline__date">{BOOKING.scheduleTo.date}</span>
                <span className="bd-timeline__place">{BOOKING.scheduleTo.place}</span>
              </div>
            </div>

            <div className="bd-payment">
              <span className="bd-payment__label">PAYMENT &amp; SETTLEMENT</span>
              <div className="bd-payment__box">
                {BOOKING.charges.map((c) => (
                  <div className="bd-payment__row" key={c.label}>
                    <span className={c.tone === "good" ? "bd-payment__row-label bd-payment__row-label--good" : "bd-payment__row-label"}>
                      {c.icon && <Icon name={c.icon} size={14} />}
                      {c.label}
                    </span>
                    <span className={c.tone === "good" ? "bd-payment__row-value bd-payment__row-value--good" : "bd-payment__row-value"}>
                      {c.value}
                    </span>
                  </div>
                ))}
                <div className="bd-payment__divider" />
                <div className="bd-payment__total">
                  <div>
                    <span className="bd-payment__total-label">Total Paid Amount</span>
                    <span className="bd-payment__total-sub">{BOOKING.paidVia}</span>
                  </div>
                  <span className="bd-payment__total-value">{BOOKING.totalPaid}</span>
                </div>
              </div>
              <div className="bd-deposit">
                <div className="bd-deposit__left">
                  <Icon name="shield" size={20} color="#0034A8" />
                  <div>
                    <span className="bd-deposit__title">Refundable Security Deposit</span>
                    <span className="bd-deposit__sub">Pre-authorized hold release upon return</span>
                  </div>
                </div>
                <span className="bd-deposit__value">{BOOKING.deposit}</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="bd-sticky-bar">
        <div className="bd-sticky-bar__left">
          <span className="bd-sticky-bar__label">{flow === "completed" ? "BOOKING STATUS" : "NEXT REQUIRED STEP"}</span>
          <span className="bd-sticky-bar__title">
            {flow === "pickup" && "Handover Key & Verify Odometer"}
            {flow === "return" && "Inspect Vehicle & Process Return"}
            {flow === "completed" && "Booking Completed — No Action Needed"}
          </span>
        </div>
        <div className="bd-sticky-bar__actions">
          {flow !== "completed" && (
            <button className="bd-cancel-btn">
              <Icon name="close" size={18} />
              Cancel / Issue Refund
            </button>
          )}
          {flow === "pickup" && (
            <button className="bd-continue-btn" onClick={() => setModalOpen(true)}>
              <Icon name="checkCircle" size={18} color="#FFFFFF" />
              Start Pickup
            </button>
          )}
          {flow === "return" && (
            <button className="bd-continue-btn" onClick={() => navigate(`/shop/bookings/${bookingId}/return`, { state: { status } })}>
              <Icon name="assignmentReturn" size={18} color="#FFFFFF" />
              Start Return
            </button>
          )}
          {flow === "completed" && (
            <Link className="bd-continue-btn" to="/shop/bookings">
              <Icon name="home" size={18} color="#FFFFFF" />
              Back to Bookings
            </Link>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="bd-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="bd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="bd-modal__header">
              <div className="bd-modal__header-left">
                <Icon name="factCheck" size={22} color="#0034A8" />
                <span className="bd-modal__title">Initiate Handover Protocol</span>
              </div>
              <button className="bd-modal__close" onClick={() => setModalOpen(false)}>
                <Icon name="close" size={16} />
              </button>
            </div>
            <p className="bd-modal__desc">
              Confirm that the rider <strong>{BOOKING.renter}</strong> has physically inspected the vehicle ({BOOKING.vehicle.split(" (")[0]} -{" "}
              {BOOKING.pickup.plate}) and approved scratch log records.
            </p>
            <div className="bd-modal__checklist">
              {CHECKLIST_ITEMS.map((item, i) => (
                <label className="bd-modal__check-row" key={item}>
                  <input type="checkbox" checked={checked[i]} onChange={() => toggleCheck(i)} />
                  <span>{item}</span>
                </label>
              ))}
            </div>
            <div className="bd-modal__footer">
              <button className="bd-modal__cancel-btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="bd-modal__proceed-btn" disabled={!allChecked} onClick={proceedToInspection}>
                Proceed to Inspection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
