import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { VEHICLES } from "../data/dummyVehicles";
import "../styles/home-page.css";
import "../styles/booking-payment-page.css";

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

function randomOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export default function BookingPayment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { vehicleId } = useParams();
  const state = location.state || {};

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

  const vehicle = state.vehicle || VEHICLES.find((v) => v.id === vehicleId) || VEHICLES[0];
  const pickupAt = state.pickupAt;
  const returnAt = state.returnAt;
  const searchLocation = state.location || "Calangute, North Goa";
  const durationDays = state.durationDays || 2;
  const baseRental = state.baseRental ?? vehicle.dailyRate * durationDays;
  const totalPayable = state.totalPayable ?? baseRental + vehicle.deposit;

  const [processing, setProcessing] = useState(false);

  function handlePay() {
    setProcessing(true);
    setTimeout(() => {
      const bookingId = `GBH-${Math.floor(1000 + Math.random() * 9000)}`;
      navigate("/booking-confirmed", {
        state: {
          vehicle,
          pickupAt,
          returnAt,
          location: searchLocation,
          durationDays,
          baseRental,
          totalPayable,
          bookingId,
          pickupOtp: randomOtp(),
        },
      });
    }, 1400);
  }

  return (
    <div className="hm-page">
      <SiteHeader />

      <main className="hm-main">
        <div className="bp-container">
          <nav className="bp-breadcrumb">
            <Link to="/">Home</Link>
            <Icon name="chevronRight" size={14} />
            <Link to={`/vehicles/${vehicle.id}`} state={{ vehicle, pickupAt, returnAt, location: searchLocation }}>
              {vehicle.brand} {vehicle.model}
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
                <div className="bp-summary__name">
                  {vehicle.brand} {vehicle.model}
                </div>
                <span className="bp-summary__dates">
                  {formatWindow(pickupAt)} – {formatWindow(returnAt)} · {searchLocation.split(",")[0]}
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
              <div className="bp-line">
                <span>Refundable security deposit</span>
                <span className="bp-line__value">₹{vehicle.deposit.toLocaleString("en-IN")}</span>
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
              <p>Razorpay checkout (UPI, card, net banking) will open here once payments go live. For now, simulate a successful payment to continue.</p>
              <span className="bp-razorpay__badge">Razorpay integration coming soon</span>
            </div>

            <button className="bp-pay-btn" type="button" disabled={processing} onClick={handlePay}>
              <Icon name={processing ? "clock" : "lock"} size={18} color="#FFFFFF" />
              {processing ? "Processing payment..." : `Pay ₹${totalPayable.toLocaleString("en-IN")} securely`}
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
