import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useRequireCompleteProfile } from "../hooks/useRequireCompleteProfile";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/booking-payment-page.css";

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BookingPayment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { vehicleId } = useParams();
  const state = location.state || {};
  const booking = state.booking;
  const vehicle = state.vehicle;
  const searchLocation = state.location || "";

  useRequireCompleteProfile(navigate);

  const [processing, setProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState("Processing payment...");
  const [error, setError] = useState(null);

  if (!booking) {
    return (
      <div className="hm-page">
        <SiteHeader />
        <main className="hm-main">
          <div className="bp-container">
            <div className="bp-card">
              <p>This booking session has expired or wasn't started properly.</p>
              <button className="bp-pay-btn" type="button" onClick={() => navigate("/")}>
                Back to Home
              </button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const durationDays = Math.max(1, Math.ceil((new Date(booking.returnAt) - new Date(booking.pickupAt)) / (1000 * 60 * 60 * 24)));
  const baseRental = booking.pricing.estimatedAmount;
  const deposit = booking.pricing.deposit;
  const totalPayable = baseRental;

  async function handlePay() {
    setProcessing(true);
    setProcessingLabel("Opening secure checkout...");
    setError(null);
    const token = localStorage.getItem("accessToken");

    try {
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady) throw new Error("Couldn't load Razorpay checkout. Check your connection and try again.");

      const order = await apiFetch(`/bookings/${booking._id}/razorpay-order`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "ONNRENT",
        description: `${order.vehicleName} rental`,
        prefill: { name: order.userName || "", contact: order.userPhone || "" },
        theme: { color: "#1A4BD1" },
        handler: async (response) => {
          setProcessingLabel("Confirming your booking...");
          try {
            const confirmed = await apiFetch(`/bookings/${booking._id}/confirm`, {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                method: "online",
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            navigate("/booking-confirmed", { state: { booking: confirmed, vehicle, location: searchLocation } });
          } catch (err) {
            setError(err.message);
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
      });

      rzp.on("payment.failed", (resp) => {
        setError(resp.error?.description || "Payment failed. Please try again.");
        setProcessing(false);
      });

      setProcessingLabel("Complete payment in the popup...");
      rzp.open();
    } catch (err) {
      setError(err.message);
      setProcessing(false);
    }
  }

  return (
    <div className="hm-page">
      <SiteHeader />

      <main className="hm-main">
        <div className="bp-container">
          <nav className="bp-breadcrumb">
            <Link to="/">Home</Link>
            <Icon name="chevronRight" size={14} />
            <Link to={`/vehicles/${vehicleId}?shopId=${booking.shopId}`} state={{ vehicle, pickupAt: booking.pickupAt, returnAt: booking.returnAt, location: searchLocation }}>
              {booking.vehicleSnapshot.name}
            </Link>
            <Icon name="chevronRight" size={14} />
            <span className="bp-breadcrumb__current">Payment</span>
          </nav>

          <div className="bp-card">
            <div className="bp-summary">
              <div className="bp-summary__icon">
                <Icon name="twoWheeler" size={24} />
              </div>
              <div>
                <div className="bp-summary__name">{booking.vehicleSnapshot.name}</div>
                <span className="bp-summary__dates">
                  {formatWindow(booking.pickupAt)} – {formatWindow(booking.returnAt)} · {booking.shopSnapshot.city}
                </span>
              </div>
            </div>

            <div className="bp-lines">
              <div className="bp-line">
                <span>
                  Base rental ({durationDays} day{durationDays > 1 ? "s" : ""})
                </span>
                <span className="bp-line__value">₹{baseRental.toLocaleString("en-IN")}</span>
              </div>
              <div className="bp-line bp-line--stacked">
                <span className="bp-line__label-stack">
                  Refundable security deposit
                  <span className="bp-deposit-note">Collected at pickup · not charged now</span>
                </span>
                <span className="bp-line__value" style={{ color: "#0034a8" }}>
                  ₹{deposit.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="bp-total">
                <span>Total Payable</span>
                <strong>₹{totalPayable.toLocaleString("en-IN")}</strong>
              </div>
            </div>

            <div className="bp-razorpay">
              <div className="bp-razorpay__icon">
                <Icon name="lock" size={20} />
              </div>
              <h3>Secure Checkout</h3>
              <p>You'll be redirected to Razorpay's secure checkout to pay via UPI, card, net banking, or wallet.</p>
              <span className="bp-razorpay__badge">Powered by Razorpay</span>
            </div>

            {error && (
              <div className="bp-line" style={{ color: "#ba1a1a" }}>
                <span>{error}</span>
              </div>
            )}

            <button className="bp-pay-btn" type="button" disabled={processing} onClick={handlePay}>
              <Icon name={processing ? "clock" : "lock"} size={18} color="#FFFFFF" />
              {processing ? processingLabel : `Pay ₹${totalPayable.toLocaleString("en-IN")} securely`}
            </button>
            <div className="bp-secure-note">
              <Icon name="shield" size={14} color="#747686" />
              256-bit encrypted · PCI-DSS compliant
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
