import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "../components/Icon";
import loginHero from "../assets/login.svg";
import "../styles/complete-profile.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export default function CompleteProfile() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  // DigiLocker verification isn't wired up yet — default to the option that
  // actually works, and the DigiLocker button itself is locked below.
  const [method, setMethod] = useState("shop");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }
    apiFetch("/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((user) => {
        if (user.name) setName(user.name);
        if (user.email) setEmail(user.email);
      })
      .catch(() => {});
  }, [navigate]);

  async function handleContinue() {
    const token = localStorage.getItem("accessToken");
    if (!name.trim()) {
      setError("Enter your full name to continue.");
      return;
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      setError("Enter a valid email address to continue.");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (!method) {
      setError("Select a way to verify your driving license to continue.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/users/me/profile", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || undefined,
          password,
          // dlVerified is intentionally not set here — real DL verification
          // (DigiLocker / physical-at-shop) isn't wired up yet, handled later.
        }),
      });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-topbar">
        <div className="profile-topbar__brand">
          <div className="profile-topbar__logo">
            <Icon name="shield" size={18} color="#FFFFFF" />
          </div>
          <span className="profile-topbar__wordmark">ONNRENT</span>
        </div>
        <button className="profile-topbar__pill">
          <Icon name="shield" size={14} color="#0034A8" />
          Help
        </button>
      </div>

      <div className="profile-main">
        <div className="profile-columns">
          <div className="profile-left">
            <div className="step-pill">
              <span className="step-pill__label">Step 3 of 3</span>
              <span className="step-pill__dot" />
              <span className="step-pill__sub">Almost there</span>
            </div>

            <div>
              <h1 className="profile-heading">Create your profile</h1>
              <p className="profile-subtext">Complete your details to start booking two-wheelers in minutes.</p>
            </div>

            <div className="trust-panel">
              <div className="trust-panel__glow" />
              <div className="trust-panel__row">
                <div className="trust-panel__icon">
                  <Icon name="shield" size={20} color="#0034A8" />
                </div>
                <div>
                  <div className="trust-panel__title">
                    Government-Verified Process
                    <Icon name="check" size={13} color="#004C1D" />
                  </div>
                  <p className="trust-panel__desc">
                    Approved by Ministry of Road Transport &amp; Highways. Seamless roadside verification.
                  </p>
                </div>
              </div>
              <div className="trust-metrics">
                <div className="trust-metric">
                  <span className="trust-metric__value" style={{ color: "#0034A8" }}>
                    3 mins
                  </span>
                  <span className="trust-metric__label">Avg. Dispatch</span>
                </div>
                <div className="trust-metric">
                  <span className="trust-metric__value" style={{ color: "#004C1D" }}>
                    ₹0 Cash
                  </span>
                  <span className="trust-metric__label">Deposit on DL</span>
                </div>
                <div className="trust-metric">
                  <span className="trust-metric__value" style={{ color: "#141B2B" }}>
                    4.9/5
                  </span>
                  <span className="trust-metric__label">Hub Rating</span>
                </div>
              </div>
            </div>

            <div
              className="showcase-block"
              style={{ backgroundImage: `url(${loginHero})`, backgroundSize: "cover", backgroundPosition: "center" }}
            >
              <div className="showcase-block__gradient">
                <span className="showcase-block__caption">Ride the city, hassle-free</span>
                <span className="showcase-block__badge">
                  <Icon name="check" size={11} color="#FFFFFF" />
                  4.9 Rated
                </span>
              </div>
            </div>
          </div>

          <div className="profile-right">
            <div className="profile-card">
              <div className="profile-card__header">
                <div className="profile-card__header-left">
                  <span className="profile-card__header-dot" />
                  <span className="profile-card__header-label">Secure Form</span>
                </div>
                <span className="profile-card__header-right">~2 min</span>
              </div>

              <div className="profile-card__body">
                {error && (
                  <div className="error-alert">
                    <Icon name="alert" size={16} className="error-alert__icon" />
                    <div className="error-alert__title">{error}</div>
                  </div>
                )}

                <div className="pf-field">
                  <div className="pf-field__label-row">
                    <span className="pf-field__label">Full Name</span>
                    <span className="pf-field__hint">As per your ID</span>
                  </div>
                  <div className="pf-input-wrap">
                    <span className="pf-input-wrap__icon">
                      <Icon name="user" size={14} />
                    </span>
                    <input
                      className="pf-input"
                      placeholder="e.g. Rohan Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="pf-field">
                  <div className="pf-field__label-row">
                    <span className="pf-field__label">Email Address</span>
                  </div>
                  <div className="pf-input-wrap">
                    <span className="pf-input-wrap__icon">
                      <Icon name="mail" size={14} />
                    </span>
                    <input
                      className="pf-input"
                      type="email"
                      placeholder="e.g. rohan@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="pf-field">
                  <div className="pf-field__label-row">
                    <span className="pf-field__label">Password</span>
                    <span className="pf-field__hint">Min {MIN_PASSWORD_LENGTH} characters</span>
                  </div>
                  <div className="pf-input-wrap">
                    <span className="pf-input-wrap__icon">
                      <Icon name="lock" size={14} />
                    </span>
                    <input
                      className="pf-input pf-input--with-toggle"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pf-input-wrap__toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
                    </button>
                  </div>
                </div>

                <div className="pf-field">
                  <div className="pf-field__label-row">
                    <span className="pf-field__label">Confirm Password</span>
                  </div>
                  <div className="pf-input-wrap">
                    <span className="pf-input-wrap__icon">
                      <Icon name="lock" size={14} />
                    </span>
                    <input
                      className="pf-input pf-input--with-toggle"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pf-input-wrap__toggle"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      <Icon name={showConfirmPassword ? "eyeOff" : "eye"} size={16} />
                    </button>
                  </div>
                </div>

                <div className="identity-section">
                  <div className="identity-section__header">
                    <span className="identity-section__title">Identity Verification</span>
                    <span className="identity-section__hint">Required to book</span>
                  </div>

                  <button className="id-option id-option--locked" disabled title="DigiLocker verification isn't available yet" type="button">
                    <div className="id-option__top">
                      <div className="id-option__left">
                        <span className="id-option__radio" />
                        <div className="id-option__body">
                          <div className="id-option__title-row">
                            <span className="id-option__title">DigiLocker Verification</span>
                          </div>
                          <p className="id-option__desc">
                            Instantly verify your license using DigiLocker. Takes less than a minute.
                          </p>
                        </div>
                      </div>
                      <span className="id-option__badge id-option__badge--locked">
                        <Icon name="lock" size={11} color="#747686" />
                        Locked
                      </span>
                    </div>
                    <div className="id-option__meta">
                      <span className="id-option__meta-left">
                        <Icon name="shield" size={13} color="#747686" />
                        Auto-fills DL number &amp; name
                      </span>
                      <span className="id-option__meta-right">
                        <Icon name="lock" size={10} color="#747686" />
                        Not available yet
                      </span>
                    </div>
                  </button>

                  <button
                    className={`id-option ${method === "shop" ? "id-option--selected" : ""}`}
                    onClick={() => setMethod("shop")}
                    type="button"
                  >
                    <div className="id-option__top">
                      <div className="id-option__left">
                        <span className={`id-option__radio ${method === "shop" ? "id-option__radio--selected" : ""}`}>
                          {method === "shop" && <span className="id-option__radio-dot" />}
                        </span>
                        <div className="id-option__body">
                          <div className="id-option__title-row">
                            <span className="id-option__title">Physical Verification at Shop</span>
                          </div>
                          <p className="id-option__desc">
                            Show your original license and Aadhaar at the shop during pickup.
                          </p>
                        </div>
                      </div>
                      <span className="id-option__badge id-option__badge--neutral">
                        <Icon name="building" size={11} color="#747686" />
                        Manual
                      </span>
                    </div>
                    <p className="id-option__notice">
                      <Icon name="clock" size={13} color="#747686" />
                      You'll need to carry a printed or digital copy of your DL.
                    </p>
                  </button>
                </div>

                <div className="summary-pill">
                  <span className="summary-pill__left">
                    <Icon name="shield" size={14} color="#0034A8" />
                    One-click profile unlocks all bike stations
                  </span>
                  <span className="summary-pill__link">Learn more</span>
                </div>

                <button className="btn-primary-dark" disabled={loading} onClick={handleContinue}>
                  {loading ? "Saving..." : "Continue"}
                  {!loading && <Icon name="arrowRight" size={12} color="#FFFFFF" />}
                </button>

                <p className="profile-footer-note">
                  By proceeding, you authorize ONNRENT to query vehicle and driving credentials under the Motor
                  Vehicles Act, 1988.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="site-footer">
        <div className="site-footer__brand">
          <span className="site-footer__logo">
            <Icon name="shield" size={12} color="#FFFFFF" />
          </span>
          © {new Date().getFullYear()} ONNRENT. All rights reserved.
        </div>
        <div className="site-footer__links">
          <span>Privacy Policy</span>
          <span>Terms of Service</span>
          <span>Help Center</span>
        </div>
      </div>
    </div>
  );
}
