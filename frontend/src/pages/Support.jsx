import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";

const SUPPORT_PHONE_DISPLAY = "+91 96343 96799";
const SUPPORT_TEL = "tel:+919634396799";
const SUPPORT_WHATSAPP = "https://api.whatsapp.com/send?phone=919634396799&text=Hi%2C%20I%20need%20help%20with%20my%20ONNRENT%20booking.";
const SUPPORT_EMAIL = "vkarnwal8279@gmail.com";
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("ONNRENT Support Request")}`;

const CHANNELS = [
  {
    icon: "phone",
    tint: "#dcfce3",
    color: "#004c1d",
    title: "Call Us",
    desc: "Talk to our support desk directly for pickup, return or payment issues.",
    tag: SUPPORT_PHONE_DISPLAY,
    tagColor: "#004c1d",
    href: SUPPORT_TEL,
  },
  {
    icon: "chat",
    tint: "#dce1ff",
    color: "#3f58b2",
    title: "WhatsApp",
    desc: "Message us for a quick response — ideal for sending photos of vehicle condition or documents.",
    tag: SUPPORT_PHONE_DISPLAY,
    tagColor: "#3f58b2",
    href: SUPPORT_WHATSAPP,
    external: true,
  },
  {
    icon: "mail",
    tint: "#e1e8fd",
    color: "#0034a8",
    title: "Email Us",
    desc: "For account issues, invoices, or anything that needs a written trail.",
    tag: SUPPORT_EMAIL,
    tagColor: "#0034a8",
    href: SUPPORT_MAILTO,
  },
];

const FAQS = [
  {
    q: "When is my refundable security deposit charged and returned?",
    a: "The deposit is never charged online — it's collected at the shop during pickup and refunded within 2 hours of the vehicle being returned, minus any extra charges (overage km, fuel shortfall, or damage) settled at return.",
  },
  {
    q: "Can I cancel a booking after paying?",
    a: "Yes — cancellation is free up to 4 hours before your scheduled pickup time. You can cancel any confirmed or held booking from the My Bookings page.",
  },
  {
    q: "What do I need to bring at pickup?",
    a: "Your original Driving Licence and Aadhaar card, plus the Pickup OTP shown on your booking confirmation. The shop verifies your identity physically before handing over the keys.",
  },
  {
    q: "What if I return the vehicle late or with less fuel?",
    a: "Extra distance beyond the included free km, and any fuel shortfall, are itemized and settled against your deposit at return — you'll see the exact breakdown before the vehicle is checked back in.",
  },
];

export default function Support() {
  return (
    <div className="hm-page">
      <SiteHeader activeNav="Support" />

      <main className="hm-main">
        <div className="hm-container">
          <section className="hm-hero">
            <span className="hm-hero__badge">
              <Icon name="checkCircle" size={13} />
              We're here 24x7
            </span>
            <h1>Support &amp; Help Center</h1>
            <p>Pickup, return or payment issue on any booking — reach us directly, any time.</p>
          </section>

          <section className="hm-why">
            <div className="hm-why__head">
              <span className="hm-section-eyebrow">Get In Touch</span>
              <h2 className="hm-section-title">Talk to Us</h2>
            </div>
            <div className="hm-why-grid">
              {CHANNELS.map((c) => (
                <a
                  className="hm-why-card hm-why-card--link"
                  key={c.title}
                  href={c.href}
                  target={c.external ? "_blank" : undefined}
                  rel={c.external ? "noopener noreferrer" : undefined}
                >
                  <div className="hm-why-card__icon" style={{ background: c.tint }}>
                    <Icon name={c.icon} size={22} color={c.color} />
                  </div>
                  <div className="hm-why-card__body">
                    <span className="hm-why-card__title">{c.title}</span>
                    <p className="hm-why-card__desc">{c.desc}</p>
                    <span className="hm-why-card__tag" style={{ color: c.tagColor }}>
                      {c.tag}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>

          <section className="hm-why">
            <div className="hm-why__head">
              <span className="hm-section-eyebrow">Common Questions</span>
              <h2 className="hm-section-title">Frequently Asked</h2>
            </div>
            <div className="sup-faq-list">
              {FAQS.map((f) => (
                <div className="sup-faq-item" key={f.q}>
                  <span className="sup-faq-item__q">
                    <Icon name="alert" size={15} color="#0034A8" />
                    {f.q}
                  </span>
                  <p className="sup-faq-item__a">{f.a}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="hiw-cta">
            <div>
              <h2>Still need help?</h2>
              <p>Our desk responds fastest over call or WhatsApp.</p>
            </div>
            <a href={SUPPORT_TEL}>
              <Icon name="phone" size={16} color="#0034A8" />
              Call {SUPPORT_PHONE_DISPLAY}
            </a>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
