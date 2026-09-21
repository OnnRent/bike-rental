import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/legal-pages.css";

export default function TermsOfService() {
  return (
    <div className="hm-page legal-page">
      <SiteHeader />
      <main className="hm-main">
        <div className="legal-container">
          <div className="legal-header">
            <h1>Terms of Service</h1>
            <p className="legal-header__meta">Last updated: 22 September 2026</p>
          </div>

          <div className="legal-toc">
            <a href="#about">About ONNRENT</a>
            <a href="#eligibility">Eligibility &amp; KYC</a>
            <a href="#booking">Bookings &amp; Payments</a>
            <a href="#pickup-return">Pickup, Return &amp; Charges</a>
            <a href="#cancellation">Cancellation</a>
            <a href="#conduct">Rider Responsibilities</a>
            <a href="#liability">Liability</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="legal-card">
            <h2 id="about">1. About ONNRENT</h2>
            <p>
              ONNRENT ("we", "us", "our", "the Platform") is a two-wheeler (bike and scooter) rental marketplace operated by
              <strong> Vansh Karnwal</strong>, an individual proprietor, based at 74, Shivpuri, Laksar, Uttarakhand, 247663, India.
              ONNRENT connects riders with independently operated rental shops ("Shops" or "Shop Owners") listed on the platform.
              By creating an account or making a booking on ONNRENT, you agree to these Terms of Service.
            </p>
            <p>
              ONNRENT is a marketplace/booking facilitator. Each vehicle is owned and made available for rent by the Shop it is
              listed under; the actual rental agreement for use of the vehicle is between you and that Shop, facilitated through
              our platform.
            </p>

            <h2 id="eligibility">2. Eligibility &amp; KYC</h2>
            <ul>
              <li>You must be at least 18 years old and hold a valid driving licence for the vehicle category you book.</li>
              <li>An ONNRENT account requires a valid Indian mobile number and a password. Providing a valid email address is required to complete your profile.</li>
              <li>
                Identity and licence verification currently happens physically at the Shop counter at pickup — you must carry
                your original Driving Licence and Aadhaar card. Instant digital verification via DigiLocker is planned for a
                future release and is not yet available.
              </li>
              <li>ONNRENT/the Shop may refuse a booking or pickup if your documents cannot be verified.</li>
            </ul>

            <h2 id="booking">3. Bookings &amp; Payments</h2>
            <ul>
              <li>Prices, fleet availability, and rental duration limits are set by each Shop and shown before you confirm a booking.</li>
              <li>You may pay the base rental amount online via Razorpay (UPI, cards, net banking) or reserve a vehicle and pay by cash at the Shop.</li>
              <li>The refundable security deposit is <strong>never charged online</strong> — it is collected in person at the Shop during pickup.</li>
              <li>An online hold on a vehicle is reserved for 10 minutes; if payment is not completed in that window, the hold expires automatically and the vehicle becomes available to others.</li>
              <li>A Pickup OTP is issued once your booking is confirmed — you (or whoever collects the vehicle on your behalf) must present it, along with your original documents, at the Shop.</li>
            </ul>

            <h2 id="pickup-return">4. Pickup, Return &amp; Charges</h2>
            <ul>
              <li>Rentals are unlimited-kilometre — there is no distance-based charge, and no fuel-shortfall charge, on any plan.</li>
              <li>
                Late return is charged as follows: returns up to 3 hours after the scheduled drop-off time are billed hourly at
                the Shop's posted hourly rate; returns more than 3 hours late are billed a full additional day at the Shop's daily
                rate, instead of the hourly rate.
              </li>
              <li>Any damage to the vehicle beyond normal wear and tear, traffic challans incurred during the rental, or missing accessories may be deducted from your security deposit, itemized at return.</li>
              <li>Your security deposit (minus any charges above) is refunded shortly after the vehicle is returned and inspected — refunds to cash payments are settled at the counter; deposits are not collected online so there is nothing to refund online in the ordinary case.</li>
            </ul>

            <h2 id="cancellation">5. Cancellation</h2>
            <p>
              See our <a href="/refund-policy">Cancellation &amp; Refund Policy</a> for full details on cancelling a booking and
              how refunds for online payments are processed.
            </p>

            <h2 id="conduct">6. Rider Responsibilities</h2>
            <ul>
              <li>You must hold a valid licence for the vehicle class you rent and comply with all applicable traffic laws.</li>
              <li>You are responsible for the vehicle from pickup until it is returned and inspected by the Shop, including any fines, tolls, or penalties incurred during that period.</li>
              <li>Subletting, sub-renting, or using the vehicle for any illegal purpose, racing, or commercial passenger/goods transport is prohibited.</li>
              <li>Helmets provided must be worn by the rider and any pillion as required by law.</li>
            </ul>

            <h2 id="liability">7. Liability &amp; Disputes</h2>
            <p>
              ONNRENT facilitates the booking and payment for a rental provided by an independent Shop. To the extent permitted
              by law, ONNRENT is not liable for the mechanical condition of a vehicle, accidents, injury, or loss arising from
              its use — these are matters between you and the Shop, and the Shop's own insurance/liability terms apply. ONNRENT
              will assist in good faith to mediate disputes raised through our support channels.
            </p>
            <p>These Terms are governed by the laws of India, with courts in Uttarakhand having jurisdiction over any dispute.</p>

            <h2 id="contact">8. Contact</h2>
            <p>
              Questions about these Terms can be sent to <a href="mailto:vkarnwal8279@gmail.com">vkarnwal8279@gmail.com</a> or
              call <a href="tel:+919634396799">+91 96343 96799</a>. See our <a href="/contact">Contact Us</a> page for full details.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
