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

function BrandPanelPassword({ phone }) {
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
              <Icon name="lock" size={13} color="#7FFC97" />
              Welcome back, +91 {phone || "your number"}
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
          <span>Step 2 of 2</span>
          <span>Enter Password</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ right: "0%" }} />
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

  // Password-based login (replaces the OTP step above, which is disabled —
  // see SKIP_OTP_SCREEN — but kept in place rather than deleted).
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetPassword1, setResetPassword1] = useState("");
  const [resetPassword2, setResetPassword2] = useState("");
  const [showResetPassword1, setShowResetPassword1] = useState(false);
  const [showResetPassword2, setShowResetPassword2] = useState(false);
  const [resetError, setResetError] = useState(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((user) => navigate(getPostLoginPath(user)))
      .catch(() => {
        // Stale/invalid token — clear it so the login form behaves normally
        // instead of silently failing every future request.
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      });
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

  // Phone step's "Continue" — replaces sendOtp() above as the active path.
  // Looks up whether this phone already has a password: if so, the rider
  // logs in with it; if not, they're onboarded straight through (no
  // verification at this step, matching this app's current OTP-bypass
  // posture) to Complete Profile, where a password gets set for next time.
  async function handlePhoneContinue() {
    if (!PHONE_REGEX.test(phone)) {
      setError({ title: "Enter a valid mobile number", text: "It should be a 10-digit number starting with 6-9." });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { hasPassword } = await apiFetch("/auth/login/check", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });

      if (hasPassword) {
        setPassword("");
        setStep("password");
        return;
      }

      const res = await apiFetch("/auth/login/onboard", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      localStorage.setItem("accessToken", res.accessToken);
      localStorage.setItem("refreshToken", res.refreshToken);
      navigate(getPostLoginPath(res.user));
    } catch (err) {
      setError({ title: "Couldn't continue", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordLogin() {
    if (!password) {
      setError({ title: "Enter your password", text: "" });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/auth/login/password", {
        method: "POST",
        body: JSON.stringify({ phone, password }),
      });
      localStorage.setItem("accessToken", res.accessToken);
      localStorage.setItem("refreshToken", res.refreshToken);
      navigate(getPostLoginPath(res.user));
    } catch (err) {
      setError({ title: err.message, text: "" });
      setPassword("");
    } finally {
      setLoading(false);
    }
  }

  function openForgotPassword() {
    setResetPassword1("");
    setResetPassword2("");
    setResetError(null);
    setResetDone(false);
    setForgotOpen(true);
  }
  function closeForgotPassword() {
    setForgotOpen(false);
  }

  // No auto-login after a reset — the rider re-enters the new password on
  // the same "password" step to actually log in, matching the requested flow.
  async function handleResetSubmit() {
    if (resetPassword1.length < 6) {
      setResetError("Password must be at least 6 characters.");
      return;
    }
    if (resetPassword1 !== resetPassword2) {
      setResetError("Passwords don't match.");
      return;
    }
    setResetSubmitting(true);
    setResetError(null);
    try {
      await apiFetch("/auth/login/reset-password", {
        method: "POST",
        body: JSON.stringify({ phone, newPassword: resetPassword1 }),
      });
      setResetDone(true);
      setPassword("");
    } catch (err) {
      setResetError(err.message);
    } finally {
      setResetSubmitting(false);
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
        {step === "phone" ? <BrandPanelPhone /> : step === "password" ? <BrandPanelPassword phone={phone} /> : <BrandPanelOtp phone={phone} />}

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
                    onKeyDown={(e) => e.key === "Enter" && handlePhoneContinue()}
                  />
                </div>
              </div>

              <button className="btn-primary" disabled={loading} onClick={handlePhoneContinue}>
                {loading ? "Checking..." : "Continue"}
                {!loading && <Icon name="arrowRight" size={14} color="#FFFFFF" />}
              </button>

              <div className="trust-row">
                <span className="trust-item">
                  <Icon name="lock" size={12} color="#0034A8" /> Password Protected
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
          ) : step === "password" ? (
            <div className="form-inner">
              <div className="otp-header-row">
                <button className="back-btn" onClick={() => setStep("phone")} aria-label="Back">
                  <Icon name="chevronLeft" size={14} />
                </button>
                <span className="otp-eyebrow">Enter Your Password</span>
              </div>

              <div>
                <h2 className="form-title form-title--lg">Welcome back</h2>
                <div className="otp-subtext-row">
                  <span>Logging in as</span>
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

              {resetDone && (
                <div className="dev-otp-hint">Password reset — enter your new password below to log in.</div>
              )}

              <div className="field-group">
                <label className="field-label" htmlFor="password">
                  Password
                </label>
                <div className="phone-input-row" style={{ position: "relative" }}>
                  <input
                    id="password"
                    className="phone-input-row__input"
                    style={{ width: "100%", paddingRight: 40 }}
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handlePasswordLogin()}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
                  </button>
                </div>
              </div>

              <button className="btn-primary" disabled={loading} onClick={handlePasswordLogin}>
                {loading ? "Logging in..." : "Log In"}
                {!loading && <Icon name="arrowRight" size={14} color="#FFFFFF" />}
              </button>

              <div className="resend-row">
                <button className="link-btn" onClick={openForgotPassword}>
                  Forgot password?
                </button>
              </div>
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

      {forgotOpen && (
        <div className="login-page" style={{ position: "fixed", inset: 0, background: "rgba(20,27,43,0.55)", zIndex: 50 }} onClick={closeForgotPassword}>
          <div
            className="login-card"
            style={{ gridTemplateColumns: "1fr", maxWidth: 420, margin: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="form-panel">
              <div className="form-inner">
                <div className="otp-header-row">
                  <span className="otp-eyebrow">Reset Password</span>
                  <button className="back-btn" onClick={closeForgotPassword} aria-label="Close">
                    <Icon name="close" size={14} />
                  </button>
                </div>

                <div>
                  <h2 className="form-title form-title--lg">Set a new password</h2>
                  <p className="form-desc">For +91 {phone}</p>
                </div>

                {resetError && (
                  <div className="error-alert">
                    <Icon name="alert" size={16} className="error-alert__icon" />
                    <div className="error-alert__title">{resetError}</div>
                  </div>
                )}

                {resetDone ? (
                  <>
                    <div className="dev-otp-hint">Password reset successfully.</div>
                    <button className="btn-primary" onClick={closeForgotPassword}>
                      Back to Log In
                      <Icon name="arrowRight" size={14} color="#FFFFFF" />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="field-group">
                      <label className="field-label" htmlFor="newPassword">
                        New Password
                      </label>
                      <div className="phone-input-row" style={{ position: "relative" }}>
                        <input
                          id="newPassword"
                          className="phone-input-row__input"
                          style={{ width: "100%", paddingRight: 40 }}
                          type={showResetPassword1 ? "text" : "password"}
                          placeholder="Min 6 characters"
                          value={resetPassword1}
                          onChange={(e) => setResetPassword1(e.target.value)}
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowResetPassword1((v) => !v)}
                          aria-label={showResetPassword1 ? "Hide password" : "Show password"}
                        >
                          <Icon name={showResetPassword1 ? "eyeOff" : "eye"} size={16} />
                        </button>
                      </div>
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="confirmNewPassword">
                        Re-enter New Password
                      </label>
                      <div className="phone-input-row" style={{ position: "relative" }}>
                        <input
                          id="confirmNewPassword"
                          className="phone-input-row__input"
                          style={{ width: "100%", paddingRight: 40 }}
                          type={showResetPassword2 ? "text" : "password"}
                          placeholder="Re-enter password"
                          value={resetPassword2}
                          onChange={(e) => setResetPassword2(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleResetSubmit()}
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowResetPassword2((v) => !v)}
                          aria-label={showResetPassword2 ? "Hide password" : "Show password"}
                        >
                          <Icon name={showResetPassword2 ? "eyeOff" : "eye"} size={16} />
                        </button>
                      </div>
                    </div>

                    <button className="btn-primary" disabled={resetSubmitting} onClick={handleResetSubmit}>
                      {resetSubmitting ? "Saving..." : "Reset Password"}
                      {!resetSubmitting && <Icon name="arrowRight" size={14} color="#FFFFFF" />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
