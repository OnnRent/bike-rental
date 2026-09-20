import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiDownload } from "../services/api";
import { useRequireCompleteProfile } from "../hooks/useRequireCompleteProfile";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/booking-confirmed-page.css";

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const dateStr = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${dateStr}, ${timeStr}`;
}

function gcalDate(value) {
  if (!value) return "";
  return new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, "");
}

export default function BookingConfirmed() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const booking = state.booking;
  const vehicle = state.vehicle;

  useRequireCompleteProfile(navigate);

  const [copied, setCopied] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [invoiceError, setInvoiceError] = useState(null);

  if (!booking) {
    return (
      <div className="hm-page">
        <SiteHeader />
        <main className="hm-main">
          <div className="bc-hero">
            <div className="bc-hero__inner">
              <p>We couldn't find that booking confirmation. It may have already been viewed.</p>
              <button className="bc-view-booking-btn" type="button" onClick={() => navigate("/my-bookings")}>
                Go to My Bookings
              </button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const pickupOtp = booking.pickupOtp || "----";
  const bookingRef = booking._id.slice(-6).toUpperCase();
  const durationDays = Math.max(1, Math.ceil((new Date(booking.returnAt) - new Date(booking.pickupAt)) / (1000 * 60 * 60 * 24)));
  const baseRental = booking.pricing.estimatedAmount;
  const deposit = booking.pricing.deposit;
  const totalPayable = baseRental;
  const shopName = booking.shopSnapshot.shopName;
  const shopAddress = `${booking.shopSnapshot.city}, ${booking.shopSnapshot.state}`;
  const mapsUrl = vehicle?.googleMapLink || `https://maps.google.com/?q=${encodeURIComponent(shopAddress)}`;

  function handleCopyOtp() {
    navigator.clipboard
      ?.writeText(pickupOtp)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      })
      .catch(() => {});
  }

  async function handleDownloadInvoice() {
    setDownloadingInvoice(true);
    setInvoiceError(null);
    try {
      const token = localStorage.getItem("accessToken");
      await apiDownload(`/bookings/${booking._id}/invoice`, `ONNRENT-Booking-${bookingRef}.pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      setInvoiceError(err.message);
    } finally {
      setDownloadingInvoice(false);
    }
  }

  const whatsappText = encodeURIComponent(
    `My ONNRENT Pickup OTP for ${booking.vehicleSnapshot.name} is ${pickupOtp}. Pickup at ${shopName}.`,
  );
  const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    `ONNRENT Pickup - ${booking.vehicleSnapshot.name}`,
  )}&dates=${gcalDate(booking.pickupAt)}/${gcalDate(booking.returnAt)}&details=${encodeURIComponent(
    `Pickup ${booking.vehicleSnapshot.name} at ${shopName}. OTP: ${pickupOtp}`,
  )}&location=${encodeURIComponent(shopAddress)}`;

  return (
    <div className="hm-page">
      <SiteHeader />

      <main className="hm-main">
        <section className="bc-hero">
          <div className="bc-hero__glow" />
          <div className="bc-hero__inner">
            <div className="bc-banner">
              <div className="bc-banner__icon">
                <div className="bc-banner__icon-circle">
                  <Icon name="checkCircle" size={40} color="#FFFFFF" />
                </div>
                <span className="bc-banner__icon-badge">
                  <Icon name="checkCircle" size={15} color="#FFFFFF" />
                </span>
              </div>
              <span className="bc-banner__pill">
                <span className="bc-banner__dot" />
                Instant Key Allocation
              </span>
              <h1>Booking Confirmed!</h1>
              <p>
                Your <strong>{booking.vehicleSnapshot.name}</strong> is reserved and ready for pickup at <span>{shopName}</span>.
              </p>
            </div>

            <div className="bc-otp-card">
              <div className="bc-otp-card__label">
                <Icon name="key" size={16} />
                Your Pickup OTP
              </div>
              <div className="bc-otp-card__value">
                <span className="bc-otp-card__digit">{pickupOtp.split("").join(" ")}</span>
              </div>
              <p className="bc-otp-card__note">Show this OTP to the shop owner at pickup to verify identity and receive physical ignition keys.</p>
              <div className="bc-otp-card__actions">
                <button className={copied ? "bc-otp-btn bc-otp-btn--copied" : "bc-otp-btn"} type="button" onClick={handleCopyOtp}>
                  <Icon name={copied ? "checkCircle" : "receiptLong"} size={16} />
                  {copied ? "Copied!" : "Copy OTP"}
                </button>
                <a className="bc-otp-btn bc-otp-btn--whatsapp" href={`https://api.whatsapp.com/send?text=${whatsappText}`} target="_blank" rel="noopener noreferrer">
                  <Icon name="chat" size={16} />
                  Save to WhatsApp
                </a>
              </div>
            </div>

            <div className="bc-details-grid">
              <div className="bc-col-left">
                <div className="bc-card bc-vehicle-card">
                  <div className="bc-vehicle-card__left">
                    <div className="bc-vehicle-card__media">
                      <Icon name="twoWheeler" size={36} color="#869efd" />
                    </div>
                    <div>
                      <div className="bc-vehicle-card__badges">
                        <span className="bc-status-pill">Confirmed</span>
                        <span className="bc-vehicle-card__ref">#{bookingRef}</span>
                      </div>
                      <div className="bc-vehicle-card__name">{booking.vehicleSnapshot.name}</div>
                      <div className="bc-vehicle-card__meta">
                        <strong>{booking.vehicleSnapshot.plate || "Assigned at pickup"}</strong>
                        <span>·</span>
                        <span>{booking.vehicleSnapshot.category}</span>
                        <span>·</span>
                        <span>{booking.vehicleSnapshot.transmission}</span>
                      </div>
                    </div>
                  </div>
                  <div className="bc-vehicle-card__deposit">
                    <span className="bc-vehicle-card__deposit-label">Security Deposit</span>
                    <span className="bc-vehicle-card__deposit-value">
                      <Icon name="verifiedUser" size={16} color="#004C1D" />₹{deposit.toLocaleString("en-IN")}
                    </span>
                    <span className="bc-vehicle-card__deposit-sub">Refunded within 2 hrs of return</span>
                  </div>
                </div>

                <div className="bc-card">
                  <div className="bc-schedule-grid">
                    <div className="bc-schedule-cell">
                      <div className="bc-schedule-cell__head" style={{ color: "#0034a8" }}>
                        <Icon name="key" size={16} color="#0034A8" />
                        Pickup Slot
                      </div>
                      <div className="bc-schedule-cell__value">{formatWindow(booking.pickupAt)}</div>
                      <div className="bc-schedule-cell__sub">{shopName}</div>
                    </div>
                    <div className="bc-schedule-cell">
                      <div className="bc-schedule-cell__head" style={{ color: "#3f58b2" }}>
                        <Icon name="assignmentReturn" size={16} color="#3F58B2" />
                        Drop-off Schedule
                      </div>
                      <div className="bc-schedule-cell__value">{formatWindow(booking.returnAt)}</div>
                      <div className="bc-schedule-cell__sub">
                        {durationDays} Full Day{durationDays > 1 ? "s" : ""} ({durationDays * 24} Hours)
                      </div>
                    </div>
                  </div>

                  <div className="bc-hub-row">
                    <div className="bc-hub-row__left">
                      <div className="bc-hub-row__icon">
                        <Icon name="storefront" size={20} />
                      </div>
                      <div>
                        <div className="bc-hub-row__name">{shopName}</div>
                        <p className="bc-hub-row__addr">{shopAddress}</p>
                      </div>
                    </div>
                    <div className="bc-hub-row__actions">
                      <a className="bc-hub-btn bc-hub-btn--primary" href={mapsUrl} target="_blank" rel="noopener noreferrer">
                        <Icon name="pinDrop" size={14} />
                        View Map
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bc-card bc-payment-card">
                <div>
                  <div className="bc-payment-card__head">
                    <span className="bc-payment-card__title">
                      <Icon name="receiptLong" size={18} color="#0034A8" />
                      Payment Summary
                    </span>
                    <span className="bc-paid-badge">Paid Online</span>
                  </div>
                  <div className="bc-payment-lines">
                    <div className="bc-payment-line">
                      <span>
                        Base rental ({durationDays} day{durationDays > 1 ? "s" : ""} × ₹{booking.pricing.dailyRate})
                      </span>
                      <span className="bc-payment-line__value">₹{baseRental.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="bc-payment-line bc-payment-line--stacked">
                      <span className="bc-payment-line__label-stack">
                        Refundable security deposit
                        <span className="bc-deposit-note">Collected at pickup · not charged now</span>
                      </span>
                      <span className="bc-payment-line__value" style={{ color: "#0034a8" }}>
                        ₹{deposit.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="bc-payment-total">
                    <div className="bc-payment-total__label">
                      <span>Grand Total Paid</span>
                      <span>via UPI / Razorpay</span>
                    </div>
                    <div className="bc-payment-total__value">
                      <strong>₹{totalPayable.toLocaleString("en-IN")}</strong>
                      <span>Ref: #{bookingRef}</span>
                    </div>
                  </div>
                </div>

                <div className="bc-payment-actions">
                  <button className="bc-view-booking-btn" type="button" onClick={() => navigate("/my-bookings")}>
                    View Booking Details
                    <Icon name="arrowRight" size={16} color="#FFFFFF" />
                  </button>
                  <div className="bc-secondary-actions">
                    <button className="bc-secondary-btn" type="button" disabled={downloadingInvoice} onClick={handleDownloadInvoice}>
                      <Icon name="download" size={15} color="#0034A8" />
                      {downloadingInvoice ? "Downloading..." : "Tax Invoice"}
                    </button>
                    <a className="bc-secondary-btn" href={gcalUrl} target="_blank" rel="noopener noreferrer">
                      <Icon name="calendar" size={15} color="#0034A8" />
                      Add to Calendar
                    </a>
                  </div>
                  {invoiceError && (
                    <p style={{ color: "#ba1a1a", fontSize: 12, marginTop: 8 }}>{invoiceError}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bc-guidelines">
              <div className="bc-guidelines__left">
                <div className="bc-guidelines__icon">
                  <Icon name="idCard" size={20} />
                </div>
                <div>
                  <div className="bc-guidelines__title">Mandatory Pickup Documents &amp; Checklist</div>
                  <p className="bc-guidelines__desc">
                    Bring your physical original Driving Licence &amp; Aadhaar card. Arrive 10 minutes prior to inspect vehicle condition and fuel level.
                  </p>
                </div>
              </div>
              <div className="bc-guidelines__checks">
                <span>
                  <Icon name="check" size={15} /> Original DL
                </span>
                <span>
                  <Icon name="check" size={15} /> Aadhaar App/Card
                </span>
                <span>
                  <Icon name="check" size={15} /> 10 Mins Early
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
