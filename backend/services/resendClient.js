const RESEND_API_URL = "https://api.resend.com/emails";

// Railway (and most PaaS hosts) block outbound raw SMTP entirely (verified:
// ports 25/465/587 all ENETUNREACH/ETIMEDOUT there, while plain HTTPS works
// fine) — so every outbound email in this app goes out over Resend's HTTPS
// API instead of SMTP/nodemailer. `attachments[].content` must be base64,
// per Resend's API. Shared by bookingNotifications.js and the SEO daily
// report so there's one place that knows how to actually send an email.
async function sendViaResend({ to, subject, html, attachments }) {
  const response = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || "onboarding@resend.dev",
      to: [to],
      subject,
      html,
      attachments: attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Resend send failed: ${data?.message || response.statusText}`);
  }
  return data;
}

module.exports = { sendViaResend };
