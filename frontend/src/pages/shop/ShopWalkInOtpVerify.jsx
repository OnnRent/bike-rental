// Not routed in App.jsx — the walk-in flow goes straight from
// ShopWalkInUserDetails to ShopWalkInPayment, skipping this step, the same
// way Login.jsx's SKIP_OTP_SCREEN bypasses OTP everywhere else while MSG91
// is disabled (backend/services/msg91.js). This page's verify handler is
// also not wired to a real OTP check (see handleVerify below) — kept as-is,
// not deleted, for when MSG91 goes live and both need real wiring together.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../../components/Icon";
import { WalkInStepper } from "../../components/WalkInStepper";
import "../../styles/shop-walkin-flow.css";

function maskPhone(phone) {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 10) return phone || "";
  return `${digits.slice(0, 2)}••• ••${digits.slice(-3)}`;
}

export default function ShopWalkInOtpVerify() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state;

  useEffect(() => {
    if (!state?.vehicle) navigate("/shop/walkin/user-details", { replace: true });
  }, [state, navigate]);

  const { vehicle, pickupAt, returnAt, userMode, phone, name } = state || {};

  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [timeLeft, setTimeLeft] = useState(28);
  const [verifying, setVerifying] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [timeLeft]);

  function handleDigitChange(i, value) {
    const v = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[i] = v;
      return next;
    });
    if (v && i < 5) inputRefs.current[i + 1]?.focus();
  }
  function handleKeyDown(i, e) {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputRefs.current[i - 1]?.focus();
  }
  function handleResend() {
    if (timeLeft > 0) return;
    setTimeLeft(28);
    setDigits(["", "", "", "", "", ""]);
    inputRefs.current[0]?.focus();
  }

  const complete = digits.every((d) => d !== "");
  const secs = timeLeft % 60;

  if (!vehicle) return null;

  function handleVerify() {
    if (!complete) return;
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      navigate("/shop/walkin/payment", { state: { vehicle, pickupAt, returnAt, userMode, phone, name } });
    }, 700);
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

      <WalkInStepper active="otp" />

      <div className="wk-body">
        <div className="wk-card">
          <div className="wk-otp-head">
            <div className="wk-otp-icon">
              <Icon name="phone" size={24} />
            </div>
            <h2>Enter Verification OTP</h2>
            <p>
              Enter the 6-digit OTP sent to the user's phone <strong>+91 {maskPhone(phone)}</strong> to authorize this walk-in booking.
            </p>
            <Link className="wk-back-link" to="/shop/walkin/user-details" state={{ vehicle, pickupAt, returnAt, userMode, phone, name }}>
              <Icon name="pencil" size={14} />
              Change phone number
            </Link>
          </div>

          <div className="wk-otp-boxes">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (inputRefs.current[i] = el)}
                className="wk-otp-box"
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleDigitChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                autoFocus={i === 0}
              />
            ))}
          </div>

          <div className="wk-otp-timer">
            {timeLeft > 0 ? (
              <>
                <Icon name="clock" size={14} />
                <span>
                  Resend code in{" "}
                  <strong>
                    0:{secs < 10 ? "0" : ""}
                    {secs}
                  </strong>
                </span>
              </>
            ) : (
              <button className="wk-otp-resend" onClick={handleResend}>
                Resend OTP
              </button>
            )}
          </div>

          <button className="wk-primary-btn" disabled={!complete || verifying} onClick={handleVerify}>
            <Icon name={verifying ? "clock" : "arrowRight"} size={18} color="#FFFFFF" />
            {verifying ? "Validating..." : "Verify & Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
