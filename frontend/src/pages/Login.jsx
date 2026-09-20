import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "../components/Icon";
import { getPostLoginPath } from "../utils/roleRouting";
import loginHero from "../assets/login.svg";
import "../styles/login.css";

const PHONE_REGEX = /^[6-9]\d{9}$/;
const RESEND_COOLDOWN_SECONDS = 30;

// OTP verification is disabled for now (no SMS provider live yet — see
// backend/services/msg91.js MSG91_ENABLED). Skip straight past the OTP
// screen after phone entry instead of making the user click through it.
// Flip this back to false once MSG91_ENABLED=true in the backend.
const SKIP_OTP_SCREEN = true;

function BrandPanelPhone() {
  return (
    <div className="brand-panel">
      <div className="brand-panel__glow-1" />
      <div className="brand-panel__glow-2" />
      <div className="brand-panel__content">
        <div className="logo-row">
          <div className="logo-badge">
            <Icon name="shield" size={20} color="#0034A8" />
          </div>
          <div>
            <div className="wordmark">ONNRENT</div>
            <div className="tagline-pill">Verified Fleet Mobility</div>
          </div>
        </div>

        <h1 className="brand-heading">Rent a bike or scooter in minutes</h1>
        <p className="brand-subtext">
          Seamless intra-city transit with verified hardware, zero operational friction, and instant cloud checkout.
        </p>

        <div className="perks">
          <div className="perk">
            <div className="perk-icon">
              <Icon name="check" size={14} color="#7FFC97" />
            </div>
            <div>
              <div className="perk-title">Instant DigiLocker KYC</div>
              <div className="perk-text">Verify your license in seconds, fully paperless.</div>
            </div>
          </div>
          <div className="perk">
            <div className="perk-icon">
              <Icon name="shield" size={14} color="#7FFC97" />
            </div>
            <div>
              <div className="perk-title">100% Verified Fleet</div>
              <div className="perk-text">Every vehicle inspected and insured before listing.</div>
            </div>
          </div>
          <div className="perk">
            <div className="perk-icon">
              <Icon name="lock" size={14} color="#7FFC97" />
            </div>
            <div>
              <div className="perk-title">Secure Keyless Unlock</div>
              <div className="perk-text">No physical keys — unlock straight from the app.</div>
            </div>
          </div>
        </div>
      </div>

      <div
        className="brand-graphic"
        style={{ backgroundImage: `url(${loginHero})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="brand-graphic__gradient" />
      </div>
    </div>
  );
}

function BrandPanelOtp({ phone }) {
  return (
    <div className="brand-panel brand-panel--otp">
      <div className="brand-panel__glow-1" />
      <div className="brand-panel__glow-2" />
      <div className="brand-panel__content">
        <div className="brand-top-strip">
          <div className="logo-row">
            <div className="logo-badge logo-badge--ghost">
              <Icon name="shield" size={20} color="#FFFFFF" />
            </div>
            <div className="wordmark">ONNRENT</div>
          </div>
          <div className="live-pill">
            <span className="live-dot" />
            Live Tracking
          </div>
        </div>

        <div
          className="brand-graphic"
          style={{
            marginTop: 24,
            marginBottom: 0,
            backgroundImage: `url(${loginHero})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="brand-graphic__gradient" />
          <div className="brand-graphic__overlay-row">
            <div className="overlay-tag">
              <Icon name="check" size={13} color="#7FFC97" />
              Verifying {phone || "your number"}
            </div>
            <div className="overlay-badge">4.8 ★ Rated</div>
          </div>
        </div>

        <div className="stat-row">
          <div className="stat-card">
            <div className="stat-label">Average Unlock</div>
            <div className="stat-value">8 sec</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Keyless Pods</div>
            <div className="stat-value">1,200+</div>
          </div>
        </div>
      </div>

      <div className="progress-wrap">
        <div className="progress-labels">
          <span>Step 2 of 3</span>
          <span>Verify OTP</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ right: "33.33%" }} />
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otpDigits, setOtpDigits] = useState(Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [devOtp, setDevOtp] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (localStorage.getItem("accessToken")) {
      navigate("/");
    }
  }, [navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((s) => Math.max(s - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function sendOtp() {
    if (!PHONE_REGEX.test(phone)) {
      setError({ title: "Enter a valid mobile number", text: "It should be a 10-digit number starting with 6-9." });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });

      if (SKIP_OTP_SCREEN) {
        // No SMS provider live yet — the backend accepts any code while
        // MSG91 is disabled, so log in directly instead of showing the OTP
        // screen.
        await verifyOtp("000000");
        return;
      }

      setDevOtp(res?.otp ?? null);
      setOtpDigits(Array(6).fill(""));
      setStep("otp");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setError({ title: "Couldn't send OTP", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(code) {
    if (!code || code.length < 6) {
      setError({ title: "Enter the 6-digit code", text: "" });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp: code }),
      });
      localStorage.setItem("accessToken", res.accessToken);
      localStorage.setItem("refreshToken", res.refreshToken);
      navigate(getPostLoginPath(res.user));
    } catch (err) {
      setError({ title: err.message, text: err.body?.attemptsLeft != null ? "Try again or resend the OTP." : "" });
      setOtpDigits(Array(6).fill(""));
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(index, value) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);

    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index, e) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        {step === "phone" ? <BrandPanelPhone /> : <BrandPanelOtp phone={phone} />}

        <div className="form-panel">
          {step === "phone" ? (
            <div className="form-inner">
              <div>
                <h2 className="form-title">Log in or Sign up</h2>
                <p className="form-desc">Enter your mobile number to continue</p>
              </div>

              {error && (
                <div className="error-alert">
                  <Icon name="alert" size={16} className="error-alert__icon" />
                  <div>
                    <div className="error-alert__title">{error.title}</div>
                    {error.text && <div className="error-alert__text">{error.text}</div>}
                  </div>
                </div>
              )}

              <div className="field-group">
                <label className="field-label" htmlFor="phone">
                  Mobile Number
                </label>
                <div className="phone-input-row">
                  <span className="phone-input-row__code">🇮🇳 +91</span>
                  <input
                    id="phone"
                    className="phone-input-row__input"
                    type="tel"
                    inputMode="numeric"
                    placeholder="98234 11092"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    onKeyDown={(e) => e.key === "Enter" && sendOtp()}
                  />
                </div>
              </div>

              <button className="btn-primary" disabled={loading} onClick={sendOtp}>
                {loading ? "Sending..." : "Continue"}
                {!loading && <Icon name="arrowRight" size={14} color="#FFFFFF" />}
              </button>

              <div className="trust-row">
                <span className="trust-item">
                  <Icon name="shield" size={12} color="#0034A8" /> OTP Verified
                </span>
                <span className="trust-item">
                  <Icon name="lock" size={12} color="#0034A8" /> Data Encrypted
                </span>
                <span className="trust-item">
                  <Icon name="check" size={12} color="#0034A8" /> No Spam Calls
                </span>
              </div>

              <p className="footer-text">By continuing, you agree to our Terms of Service and Privacy Policy</p>
            </div>
          ) : (
            <div className="form-inner">
              <div className="otp-header-row">
                <button className="back-btn" onClick={() => setStep("phone")} aria-label="Back">
                  <Icon name="chevronLeft" size={14} />
                </button>
                <span className="otp-eyebrow">Enter Verification Code</span>
              </div>

              <div>
                <h2 className="form-title form-title--lg">Verify OTP</h2>
                <div className="otp-subtext-row">
                  <span>Code sent to</span>
                  <strong>+91 {phone}</strong>
                  <button className="link-btn" onClick={() => setStep("phone")}>
                    Edit
                  </button>
                </div>
              </div>

              {error && (
                <div className="error-alert">
                  <Icon name="alert" size={16} className="error-alert__icon" />
                  <div>
                    <div className="error-alert__title">{error.title}</div>
                    {error.text && <div className="error-alert__text">{error.text}</div>}
                  </div>
                </div>
              )}

              {devOtp && (
                <div className="dev-otp-hint">Dev mode — your OTP is {devOtp} (no SMS provider configured yet)</div>
              )}

              <div className="otp-inputs-row">
                {otpDigits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    className="otp-input-box"
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    disabled={loading}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  />
                ))}
              </div>

              <button className="btn-primary" disabled={loading} onClick={() => verifyOtp(otpDigits.join(""))}>
                {loading ? "Verifying..." : "Verify OTP"}
                {!loading && <Icon name="arrowRight" size={14} color="#FFFFFF" />}
              </button>

              <div className="resend-row">
                {cooldown > 0 ? (
                  <span>Resend OTP in {cooldown}s</span>
                ) : (
                  <button className="link-btn" onClick={sendOtp} disabled={loading}>
                    Resend OTP
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
