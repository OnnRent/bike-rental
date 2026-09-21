import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/legal-pages.css";

export default function PrivacyPolicy() {
  return (
    <div className="hm-page legal-page">
      <SiteHeader />
      <main className="hm-main">
        <div className="legal-container">
          <div className="legal-header">
            <h1>Privacy Policy</h1>
            <p className="legal-header__meta">Last updated: 22 September 2026</p>
          </div>

          <div className="legal-toc">
            <a href="#collect">What We Collect</a>
            <a href="#use">How We Use It</a>
            <a href="#share">Who We Share It With</a>
            <a href="#storage">Storage &amp; Security</a>
            <a href="#rights">Your Rights</a>
            <a href="#cookies">Cookies &amp; Analytics</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="legal-card">
            <p>
              ONNRENT ("we", "us") is operated by Vansh Karnwal. This policy explains what personal data we collect when you use
              our website and app, why we collect it, and how it is protected.
            </p>

            <h2 id="collect">1. What We Collect</h2>
            <ul>
              <li><strong>Account details:</strong> your name, mobile number, email address, and a securely hashed password (we never store your password in plain text).</li>
              <li><strong>Identity details:</strong> your Driving Licence number, entered by you to help the Shop verify your identity at pickup. We do not collect or store your Aadhaar number through the platform — Aadhaar and licence originals are checked physically by the Shop at pickup.</li>
              <li><strong>Booking data:</strong> the vehicles, shops, dates, and prices of your bookings, and your booking history.</li>
              <li><strong>Payment data:</strong> we do not store your card, UPI, or bank details. Online payments are processed entirely by Razorpay, our payment gateway partner, under their own security standards (PCI-DSS compliant).</li>
              <li><strong>Location preference:</strong> the city you select to search for vehicles.</li>
              <li><strong>Usage data:</strong> basic, aggregated site-performance and usage analytics (see "Cookies &amp; Analytics" below).</li>
            </ul>

            <h2 id="use">2. How We Use It</h2>
            <ul>
              <li>To create and manage your account, and let you log in with your phone number and password.</li>
              <li>To process bookings, payments, and refunds, and to coordinate pickup/return with the Shop you booked.</li>
              <li>To send you booking confirmations, cancellation notices, return/settlement receipts, and pickup reminders, by email, SMS, and/or WhatsApp.</li>
              <li>To respond to support requests you send us.</li>
              <li>To detect and prevent fraud, abuse, or double-booking of vehicles.</li>
            </ul>

            <h2 id="share">3. Who We Share It With</h2>
            <p>We only share your data with the parties needed to actually deliver the service:</p>
            <ul>
              <li><strong>The Shop</strong> you book with — your name, phone number, and licence details, so they can verify you and hand over the vehicle.</li>
              <li><strong>Razorpay</strong> — to process online payments and refunds.</li>
              <li><strong>MSG91</strong> — to send OTP, SMS, and WhatsApp notifications (only when this channel is active).</li>
              <li><strong>Resend</strong> — to deliver transactional emails (booking confirmations, receipts).</li>
            </ul>
            <p>We do not sell your personal data to third parties, and we do not use it for third-party advertising.</p>

            <h2 id="storage">4. Storage &amp; Security</h2>
            <p>
              Your data is stored in a MongoDB Atlas database. Passwords are hashed with bcrypt before storage and are never
              stored or transmitted in plain text. Access to rider and booking data is restricted to the Shop a booking belongs
              to and platform administrators.
            </p>

            <h2 id="rights">5. Your Rights</h2>
            <p>
              You can view and update your profile details from the app at any time. To request a copy of your data, ask us to
              correct inaccurate details, or ask us to delete your account and associated personal data (subject to what we're
              required to retain for bookings already completed, e.g. for tax/accounting records), email us at{" "}
              <a href="mailto:vkarnwal8279@gmail.com">vkarnwal8279@gmail.com</a>.
            </p>

            <h2 id="cookies">6. Cookies &amp; Analytics</h2>
            <p>
              Our website uses Vercel Analytics and Vercel Speed Insights to understand aggregated, anonymized site usage and
              performance — this does not identify you individually and is used only to improve the site. We use your browser's
              local storage to keep you logged in between visits; we do not use third-party advertising or tracking cookies.
            </p>

            <h2 id="contact">7. Contact</h2>
            <p>
              Questions about this Privacy Policy can be sent to <a href="mailto:vkarnwal8279@gmail.com">vkarnwal8279@gmail.com</a>{" "}
              or call <a href="tel:+919634396799">+91 96343 96799</a>.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
