import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/legal-pages.css";

const CHANNELS = [
  {
    icon: "phone",
    tint: "#dcfce3",
    color: "#004c1d",
    title: "Call Us",
    desc: "For pickup, return, or payment issues.",
    value: "+91 96343 96799",
    href: "tel:+919634396799",
  },
  {
    icon: "chat",
    tint: "#dce1ff",
    color: "#3f58b2",
    title: "WhatsApp",
    desc: "Quick response — good for sharing photos or documents.",
    value: "+91 96343 96799",
    href: "https://api.whatsapp.com/send?phone=919634396799&text=Hi%2C%20I%20need%20help%20with%20my%20ONNRENT%20booking.",
    external: true,
  },
  {
    icon: "mail",
    tint: "#e1e8fd",
    color: "#0034a8",
    title: "Email Us",
    desc: "For account issues, invoices, or a written record.",
    value: "vkarnwal8279@gmail.com",
    href: "mailto:vkarnwal8279@gmail.com?subject=ONNRENT%20Support%20Request",
  },
];

export default function ContactUs() {
  return (
    <div className="hm-page legal-page">
      <SiteHeader />
      <main className="hm-main">
        <div className="legal-container">
          <div className="legal-header">
            <h1>Contact Us</h1>
            <p className="legal-header__meta">We usually respond within a few hours.</p>
          </div>

          <div className="contact-grid">
            {CHANNELS.map((c) => (
              <a
                className="contact-card"
                key={c.title}
                href={c.href}
                target={c.external ? "_blank" : undefined}
                rel={c.external ? "noreferrer" : undefined}
              >
                <div className="contact-card__icon" style={{ background: c.tint }}>
                  <Icon name={c.icon} size={20} color={c.color} />
                </div>
                <span className="contact-card__title">{c.title}</span>
                <span className="contact-card__desc">{c.desc}</span>
                <span className="contact-card__value" style={{ color: c.color }}>
                  {c.value}
                </span>
              </a>
            ))}
          </div>

          <div className="contact-address-card">
            <h3>Registered / Operating Address</h3>
            <p>
              ONNRENT
              <br />
              Operated by Vansh Karnwal
              <br />
              74, Shivpuri, Laksar,
              <br />
              Uttarakhand, 247663
              <br />
              India
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
