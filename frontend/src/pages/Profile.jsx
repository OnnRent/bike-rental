import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/profile-page.css";

export default function Profile() {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

  function confirmLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  }

  return (
    <div className="hm-page">
      <SiteHeader activeNav="" />

      <main className="hm-main">
        <div className="pf-container">
          <nav className="pf-breadcrumb">
            <Link to="/">ONNRENT Home</Link>
            <Icon name="chevronRight" size={14} />
            <span className="pf-breadcrumb__current">Rider Profile</span>
            <Icon name="chevronRight" size={14} />
            <span>Account &amp; KYC</span>
          </nav>

          <div className="pf-title-row">
            <h1>Account &amp; Profile</h1>
            <span className="pf-shield-badge">
              <Icon name="verifiedUser" size={15} />
              Physical Verification Active
            </span>
          </div>

          <div className="pf-grid">
            <div className="pf-col">
              <div className="pf-card">
                <div className="pf-identity-head">
                  <div className="pf-avatar">
                    <Icon name="user" size={32} />
                    <span className="pf-avatar__badge" title="Physically verified at shop">
                      <Icon name="check" size={14} color="#FFFFFF" />
                    </span>
                  </div>
                  <div className="pf-identity-body">
                    <div className="pf-identity-name-row">
                      <h2>Kurnia Lee</h2>
                      <span className="pf-tier-chip">Silver Rider</span>
                    </div>
                    <p className="pf-identity-sub">Member since October 2023</p>
                    <div className="pf-identity-stat">
                      <Icon name="star" size={15} color="#3F58B2" />
                      3 rides completed · 400 pts to Gold
                    </div>
                  </div>
                </div>

                <div className="pf-tier-progress">
                  <div className="pf-tier-progress__row">
                    <span>Tier Status</span>
                    <span>Silver (60% to Gold)</span>
                  </div>
                  <div className="pf-tier-progress__track">
                    <div className="pf-tier-progress__fill" style={{ width: "60%" }} />
                  </div>
                </div>

                <div className="pf-contact-strip">
                  <div className="pf-contact-row">
                    <div className="pf-contact-row__left">
                      <div className="pf-contact-row__icon">
                        <Icon name="phone" size={16} />
                      </div>
                      <div>
                        <span className="pf-contact-row__label">Primary Mobile</span>
                        <span className="pf-contact-row__value">+91 98234 11092</span>
                      </div>
                    </div>
                    <button className="pf-contact-row__change" type="button" disabled title="Contact number change coming soon">
                      Change
                    </button>
                  </div>
                  <div className="pf-contact-row">
                    <div className="pf-contact-row__left">
                      <div className="pf-contact-row__icon">
                        <Icon name="mail" size={16} />
                      </div>
                      <div>
                        <span className="pf-contact-row__label">Registered Email</span>
                        <span className="pf-contact-row__value">kurnia.lee@gmail.com</span>
                      </div>
                    </div>
                    <span className="pf-contact-row__verified">
                      <Icon name="checkCircle" size={14} />
                      Primary
                    </span>
                  </div>
                </div>
              </div>

              <div className="pf-card">
                <div className="pf-kyc-head">
                  <div className="pf-kyc-head__left">
                    <div className="pf-kyc-icon">
                      <Icon name="alert" size={20} />
                    </div>
                    <div>
                      <h3>Identity Verification</h3>
                      <span>Pending documentation</span>
                    </div>
                  </div>
                  <span className="pf-kyc-status-pill">
                    <Icon name="ban" size={12} />
                    Not Verified
                  </span>
                </div>

                <div className="pf-kyc-warning">
                  <span className="pf-kyc-warning__title">
                    <Icon name="alert" size={16} />
                    Rental Clearance Pending
                  </span>
                  <p>Indian motor vehicle regulations require a verified Driving Licence (MCWG) prior to vehicle release.</p>
                </div>

                <div className="pf-kyc-cta">
                  <div className="pf-kyc-cta__head">
                    <div className="pf-kyc-cta__icon">DL</div>
                    <div>
                      <div className="pf-kyc-cta__title">Verify with DigiLocker</div>
                      <p className="pf-kyc-cta__desc">Fast, secure paperless verification directly via UIDAI &amp; Parivahan Sewa.</p>
                    </div>
                  </div>
                  <button className="pf-kyc-btn" type="button" disabled>
                    <Icon name="lock" size={16} color="#FFFFFF" />
                    Verify with DigiLocker
                  </button>
                  <span className="pf-kyc-coming-soon">DigiLocker integration coming soon</span>
                  <div className="pf-kyc-alt">
                    For now, identity is verified <strong>physically at the shop during pickup</strong>.
                  </div>
                </div>
              </div>

              <div className="pf-card pf-danger-card">
                <div className="pf-danger-left">
                  <Icon name="logout" size={20} color="#747686" />
                  <div>
                    <div className="pf-danger-title">End Rider Session</div>
                    <span className="pf-danger-sub">Log out on this browser securely</span>
                  </div>
                </div>
                <button className="pf-logout-btn" type="button" onClick={() => setShowLogoutModal(true)}>
                  <Icon name="logout" size={16} color="#BA1A1A" />
                  Log out
                </button>
              </div>
            </div>

            <div className="pf-col">
              <div className="pf-card">
                <h3 className="pf-stats-title">Ride Statistics</h3>
                <div className="pf-stats-grid">
                  <div className="pf-stat-cell">
                    <span className="pf-stat-cell__head">
                      <Icon name="twoWheeler" size={15} />
                      Total Bookings
                    </span>
                    <span className="pf-stat-cell__value">4</span>
                    <span className="pf-stat-cell__sub pf-stat-cell__sub--good">100% On-time Return</span>
                  </div>
                  <div className="pf-stat-cell">
                    <span className="pf-stat-cell__head">
                      <Icon name="gauge" size={15} />
                      Kilometers
                    </span>
                    <span className="pf-stat-cell__value">
                      860 <span>km</span>
                    </span>
                    <span className="pf-stat-cell__sub">Across 3 Hubs</span>
                  </div>
                  <div className="pf-stat-cell">
                    <span className="pf-stat-cell__head">
                      <Icon name="eco" size={15} />
                      EV Trips
                    </span>
                    <span className="pf-stat-cell__value">2</span>
                    <span className="pf-stat-cell__sub pf-stat-cell__sub--good">38 kg CO₂ Saved</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />

      {showLogoutModal && (
        <div className="pf-modal-overlay" onClick={() => setShowLogoutModal(false)}>
          <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pf-modal-head">
              <div className="pf-modal-icon">
                <Icon name="logout" size={24} />
              </div>
              <div>
                <h4>Sign out of ONNRENT?</h4>
                <span>Active booking tokens and key handshakes will be preserved safely.</span>
              </div>
            </div>
            <div className="pf-modal-note">
              <Icon name="lock" size={16} color="#0034A8" />
              Your profile and booking history remain saved for your next visit.
            </div>
            <div className="pf-modal-actions">
              <button className="pf-modal-cancel" type="button" onClick={() => setShowLogoutModal(false)}>
                Cancel
              </button>
              <button className="pf-modal-confirm" type="button" onClick={confirmLogout}>
                <Icon name="logout" size={16} color="#FFFFFF" />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
