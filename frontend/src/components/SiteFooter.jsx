import { Icon } from "./Icon";

const FOOTER_LOCATIONS = ["North Goa (Calangute, Anjuna)", "South Goa (Madgaon, Palolem)", "Airport Delivery (GOI & GOX)", "Electric Scooters (EV Fleet)"];
const FOOTER_GUIDELINES = ["Rental Terms & Fuel Policy", "KYC & Licence Verification", "Security Deposit & Refunds", "Helmet & Pillions Safety"];

export function SiteFooter() {
  return (
    <footer className="hm-footer">
      <div className="hm-footer__inner">
        <div className="hm-footer-grid">
          <div className="hm-footer-col">
            <div className="hm-footer-brand">
              <div className="hm-footer-brand__icon">
                <Icon name="twoWheeler" size={16} color="#FFFFFF" />
              </div>
              <span>ONNRENT</span>
            </div>
            <p>India's premier two-wheeler rental marketplace for daily commutes, coastal getaways, and seamless intra-city travel.</p>
            <span className="hm-footer-verified">
              <Icon name="checkCircle" size={15} />
              Govt. &amp; RTO Approved Fleet
            </span>
          </div>
          <div className="hm-footer-col">
            <span className="hm-footer-col__title">Fleet &amp; Locations</span>
            {FOOTER_LOCATIONS.map((l) => (
              <span className="hm-footer-link" key={l}>
                {l}
              </span>
            ))}
          </div>
          <div className="hm-footer-col">
            <span className="hm-footer-col__title">Rider Guidelines</span>
            {FOOTER_GUIDELINES.map((l) => (
              <span className="hm-footer-link" key={l}>
                {l}
              </span>
            ))}
          </div>
          <div className="hm-footer-col">
            <span className="hm-footer-col__title">Emergency &amp; Assistance</span>
            <div className="hm-footer-hotline">
              <span className="hm-footer-hotline__head">
                <Icon name="alert" size={16} color="#93000A" />
                24/7 Roadside Hotline
              </span>
              <p className="hm-footer-hotline__number">1800-419-8356</p>
              <p>Instant roadside towing, puncture assist &amp; battery swap support across Goa.</p>
            </div>
          </div>
        </div>
        <div className="hm-footer-bottom">
          <span>© 2026 ONNRENT Mobility Technologies Pvt. Ltd. All rights reserved.</span>
          <div className="hm-footer-bottom__links">
            <span className="hm-footer-link">Terms of Service</span>
            <span className="hm-footer-link">Privacy Policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
