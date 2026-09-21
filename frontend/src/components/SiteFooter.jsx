import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "./Icon";

const FOOTER_GUIDELINES = ["Rental Terms & Fuel Policy", "KYC & Licence Verification", "Security Deposit & Refunds", "Helmet & Pillions Safety"];

export function SiteFooter() {
  const [cities, setCities] = useState([]);

  useEffect(() => {
    apiFetch("/admin/locations?limit=50")
      .then((res) => {
        const distinct = [...new Set((res.items || []).map((l) => l.city))];
        setCities(distinct.slice(0, 5));
      })
      .catch(() => {});
  }, []);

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
            <p>India's premier two-wheeler rental marketplace for daily commutes, weekend getaways, and seamless intra-city travel — across every city we operate in.</p>
            <span className="hm-footer-verified">
              <Icon name="checkCircle" size={15} />
              Govt. &amp; RTO Approved Fleet
            </span>
          </div>
          <div className="hm-footer-col">
            <span className="hm-footer-col__title">Cities We Serve</span>
            {cities.length === 0 ? (
              <span className="hm-footer-link">Loading cities...</span>
            ) : (
              cities.map((c) => (
                <span className="hm-footer-link" key={c}>
                  {c}
                </span>
              ))
            )}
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
              <p className="hm-footer-hotline__number">+91 96343 96799</p>
              <p>Instant roadside towing, puncture assist &amp; battery swap support nationwide.</p>
            </div>
          </div>
        </div>
        <div className="hm-footer-bottom">
          <span>© {new Date().getFullYear()} ONNRENT. Operated by Vansh Karnwal. All rights reserved.</span>
          <div className="hm-footer-bottom__links">
            <Link className="hm-footer-link" to="/about">About Us</Link>
            <Link className="hm-footer-link" to="/contact">Contact Us</Link>
            <Link className="hm-footer-link" to="/terms">Terms of Service</Link>
            <Link className="hm-footer-link" to="/privacy">Privacy Policy</Link>
            <Link className="hm-footer-link" to="/refund-policy">Cancellation &amp; Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
