import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/legal-pages.css";

export default function RefundPolicy() {
  return (
    <div className="hm-page legal-page">
      <SiteHeader />
      <main className="hm-main">
        <div className="legal-container">
          <div className="legal-header">
            <h1>Cancellation &amp; Refund Policy</h1>
            <p className="legal-header__meta">Last updated: 22 September 2026</p>
          </div>

          <div className="legal-card">
            <h2>1. Cancelling a Booking</h2>
            <p>
              You can cancel any booking that is still in "Hold" or "Confirmed" status from the <a href="/my-bookings">My Bookings</a>{" "}
              page — cancellation is free, with no cancellation fee charged by ONNRENT.
            </p>
            <p>Once a booking moves to "Active" (the vehicle has been picked up), it can no longer be cancelled — it must be completed as a normal return instead.</p>

            <h2>2. Refunds for Online Payments</h2>
            <p>
              If you paid the base rental amount online (via Razorpay — UPI, card, or net banking) and then cancel a confirmed
              booking, a refund is <strong>automatically initiated</strong> to your original payment method at the moment you
              cancel. You do not need to raise a separate refund request.
            </p>
            <ul>
              <li>Refunds are processed through Razorpay. Depending on your bank/payment method, funds typically reflect in your account within <strong>5–7 business days</strong>, though many UPI/card refunds complete much sooner.</li>
              <li>You'll see a confirmation the moment the refund is initiated, and a further update once it's confirmed complete.</li>
              <li>No deduction is made from an online refund for a straightforward pre-pickup cancellation — you get back exactly what you paid.</li>
            </ul>

            <h2>3. Cash / Pay-at-Pickup Bookings</h2>
            <p>Since no payment was collected online for a cash booking, cancelling one does not involve a refund — there is simply nothing charged.</p>

            <h2>4. Security Deposit Refunds</h2>
            <p>
              The refundable security deposit is collected in person at the Shop at pickup, never online — so it is never part
              of an online refund. It is settled directly with the Shop after the vehicle is returned and inspected:
            </p>
            <ul>
              <li>If no extra charges apply (no damage, no late return beyond the grace period), your full deposit is returned to you at the counter.</li>
              <li>If any charges apply (see below), they are itemized and deducted from your deposit; any balance is returned to you, and any shortfall is collected from you at the counter.</li>
            </ul>

            <h2>5. What Can Be Charged at Return</h2>
            <p>ONNRENT/Shops do not charge for distance travelled (unlimited km on every plan) or fuel shortfall. The only charges that can apply at return are:</p>
            <ul>
              <li><strong>Late return</strong> — up to 3 hours late is billed hourly at the Shop's posted rate; beyond 3 hours late, a full extra day is billed instead.</li>
              <li><strong>Damage</strong> to the vehicle beyond normal wear and tear, found at inspection.</li>
              <li><strong>Traffic challans</strong> incurred on the vehicle during your rental window.</li>
            </ul>
            <p>Every return generates an itemized settlement — including a "no extra charges" confirmation when nothing is owed — sent to you by email.</p>

            <h2>6. If a Refund Fails or Doesn't Arrive</h2>
            <p>
              In the rare case an online refund doesn't complete, contact us with your booking reference at{" "}
              <a href="mailto:vkarnwal8279@gmail.com">vkarnwal8279@gmail.com</a> or{" "}
              <a href="tel:+919634396799">+91 96343 96799</a>, and we'll investigate directly with Razorpay.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
