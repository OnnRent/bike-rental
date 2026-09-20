import { useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";

const STEPS = [
  {
    icon: "pinDrop",
    tint: "#e1e8fd",
    color: "#0034a8",
    title: "1. Pick a city & trip window",
    desc: "Choose your pickup city and exact pickup/drop-off date & time — availability is checked live against real inventory, not estimates.",
  },
  {
    icon: "twoWheeler",
    tint: "#dce1ff",
    color: "#3f58b2",
    title: "2. Browse & compare",
    desc: "See every scooter, bike and EV listed for that city and window, with real per-day pricing. Sold-out vehicles are shown too, marked clearly.",
  },
  {
    icon: "lock",
    tint: "#dcfce3",
    color: "#004c1d",
    title: "3. Book & pay securely",
    desc: "Pay the rental amount online via Razorpay (UPI, cards, net banking) or reserve now and pay cash at pickup. The refundable deposit is collected at the shop, never charged online.",
  },
  {
    icon: "key",
    tint: "#dce1ff",
    color: "#0034a8",
    title: "4. Show your Pickup OTP",
    desc: "Arrive with your original Driving Licence & Aadhaar. Show the shop your Pickup OTP to verify your identity and collect the keys.",
  },
  {
    icon: "assignmentReturn",
    tint: "#dcfce3",
    color: "#004c1d",
    title: "5. Ride & return",
    desc: "Enjoy your ride. Return the vehicle by your drop-off time — any extra distance or fuel shortfall is settled transparently, and your deposit is refunded within 2 hours.",
  },
];

const FACTS = [
  { icon: "shield", label: "Free cancellation up to 4 hrs before pickup" },
  { icon: "refresh", label: "Deposit refunded within 2 hours of return" },
  { icon: "checkCircle", label: "RTO Registered & Verified Fleet" },
  { icon: "gauge", label: "Live, real-time vehicle availability" },
];

export default function HowItWorks() {
  const navigate = useNavigate();

  return (
    <div className="hm-page">
      <SiteHeader activeNav="How it Works" />

      <main className="hm-main">
        <div className="hm-container">
          <section className="hm-hero">
            <span className="hm-hero__badge">
              <Icon name="checkCircle" size={13} />
              Simple &amp; Transparent
            </span>
            <h1>How ONNRENT Works</h1>
            <p>From picking a city to handing back the keys — five straightforward steps, with real availability and real pricing at every stage.</p>
          </section>

          <section className="hm-why">
            <div className="hm-why__head">
              <span className="hm-section-eyebrow">The Rental Journey</span>
              <h2 className="hm-section-title">Five Steps, Start to Finish</h2>
            </div>
            <div className="hm-why-grid hm-why-grid--steps">
              {STEPS.map((s) => (
                <div className="hm-why-card" key={s.title}>
                  <div className="hm-why-card__icon" style={{ background: s.tint }}>
                    <Icon name={s.icon} size={22} color={s.color} />
                  </div>
                  <div className="hm-why-card__body">
                    <span className="hm-why-card__title">{s.title}</span>
                    <p className="hm-why-card__desc">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="hm-trust-bar">
            {FACTS.map((f) => (
              <div className="hm-trust-bar__item" key={f.label}>
                <Icon name={f.icon} size={18} color="#0034A8" />
                {f.label}
              </div>
            ))}
          </section>

          <section className="hiw-cta">
            <div>
              <h2>Ready to ride?</h2>
              <p>Pick your city and see what's available right now.</p>
            </div>
            <button type="button" onClick={() => navigate("/")}>
              Explore Vehicles
              <Icon name="arrowRight" size={16} color="#0034A8" />
            </button>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
