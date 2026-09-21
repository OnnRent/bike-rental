import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/legal-pages.css";

export default function AboutUs() {
  return (
    <div className="hm-page legal-page">
      <SiteHeader />
      <main className="hm-main">
        <div className="legal-container">
          <div className="legal-header">
            <h1>About ONNRENT</h1>
          </div>

          <div className="legal-card">
            <p>
              ONNRENT is a two-wheeler (bike and scooter) rental marketplace, built to make renting a ride for a day, a weekend,
              or a full trip as simple as booking a cab. We connect riders directly with independently run rental shops, with
              live vehicle availability, transparent per-day pricing, and secure online payment through Razorpay.
            </p>
            <p>
              Riders can browse real inventory by city and date, book online with a small refundable hold, and pick up their
              vehicle using a one-time Pickup OTP — no paperwork beyond showing an original Driving Licence and Aadhaar card at
              the counter. Every rental is unlimited-kilometre, with a clear, itemized settlement at return.
            </p>
            <p>
              For Shop Owners, ONNRENT provides a full booking and fleet management console — real-time bookings, walk-in
              booking support, fleet utilization analytics, and automated payment/refund handling — so shops can focus on their
              fleet, not spreadsheets.
            </p>
            <p>
              ONNRENT is operated by <strong>Vansh Karnwal</strong>, based in Uttarakhand, India. See our{" "}
              <a href="/contact">Contact Us</a> page for how to reach us, and our{" "}
              <a href="/terms">Terms of Service</a>, <a href="/privacy">Privacy Policy</a>, and{" "}
              <a href="/refund-policy">Cancellation &amp; Refund Policy</a> for the details of how the platform works.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
