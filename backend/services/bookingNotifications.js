const nodemailer = require("nodemailer");
const twilio = require("twilio");
const User = require("../models/User");
const { buildBookingPdf } = require("./bookingPdf");

// Both clients are built lazily, the same way the Razorpay client is in
// bookingController — missing credentials must never crash the server, only
// skip the send (logged clearly) until real creds are added to .env.
let mailTransporter = null;
function getMailTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!mailTransporter) {
    mailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return mailTransporter;
}

let twilioClient = null;
function getTwilioClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) return null;
  if (!twilioClient) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return twilioClient;
}

function formatDateTime(value) {
  const d = new Date(value);
  return (
    d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) +
    ", " +
    d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
  );
}

function confirmationEmailHtml(booking, bookingRef) {
  return `
    <div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <div style="background:#1A4BD1; color:#fff; padding:20px 24px; border-radius:12px 12px 0 0;">
        <h1 style="margin:0; font-size:18px;">ONNRENT</h1>
        <p style="margin:4px 0 0; font-size:13px; opacity:0.9;">Booking Confirmed</p>
      </div>
      <div style="border:1px solid #E3E6EF; border-top:none; border-radius:0 0 12px 12px; padding:24px;">
        <p style="font-size:15px; color:#141B2B;">Your <strong>${booking.vehicleSnapshot.name}</strong> is booked at <strong>${booking.shopSnapshot.shopName}</strong>.</p>
        <div style="background:#F4F6FC; border-radius:10px; padding:14px 16px; margin:16px 0;">
          <p style="margin:0; font-size:11px; color:#5B6072; text-transform:uppercase; letter-spacing:0.4px;">Pickup OTP</p>
          <p style="margin:4px 0 0; font-size:24px; font-weight:700; color:#1A4BD1; letter-spacing:6px;">${booking.pickupOtp || "----"}</p>
        </div>
        <table style="width:100%; font-size:13px; color:#141B2B; border-collapse:collapse;">
          <tr><td style="padding:4px 0; color:#5B6072;">Booking Ref</td><td style="padding:4px 0; text-align:right;">#${bookingRef}</td></tr>
          <tr><td style="padding:4px 0; color:#5B6072;">Pickup</td><td style="padding:4px 0; text-align:right;">${formatDateTime(booking.pickupAt)}</td></tr>
          <tr><td style="padding:4px 0; color:#5B6072;">Drop-off</td><td style="padding:4px 0; text-align:right;">${formatDateTime(booking.returnAt)}</td></tr>
          <tr><td style="padding:4px 0; color:#5B6072;">Total Paid</td><td style="padding:4px 0; text-align:right; font-weight:700;">Rs. ${booking.pricing.estimatedAmount.toLocaleString("en-IN")}</td></tr>
        </table>
        <p style="font-size:12px; color:#5B6072; margin-top:20px;">Full details are in the attached PDF. Bring your original Driving Licence and Aadhaar card to the pickup counter.</p>
      </div>
    </div>
  `;
}

async function sendBookingConfirmationEmail(booking, user) {
  const transporter = getMailTransporter();
  if (!transporter) {
    console.log(`[notify] SMTP not configured — skipping confirmation email for booking ${booking._id}`);
    return;
  }
  if (!user?.email) {
    console.log(`[notify] No email on file for user ${booking.userId} — skipping confirmation email`);
    return;
  }

  const bookingRef = booking._id.toString().slice(-6).toUpperCase();
  const pdfBuffer = await buildBookingPdf(booking);

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: `Booking Confirmed — ${booking.vehicleSnapshot.name} (#${bookingRef})`,
    html: confirmationEmailHtml(booking, bookingRef),
    attachments: [{ filename: `ONNRENT-Booking-${bookingRef}.pdf`, content: pdfBuffer, contentType: "application/pdf" }],
  });
}

async function sendBookingConfirmationSms(booking) {
  const client = getTwilioClient();
  const bookingRef = booking._id.toString().slice(-6).toUpperCase();
  const body =
    `ONNRENT: Booking confirmed! ${booking.vehicleSnapshot.name} at ${booking.shopSnapshot.shopName} on ${formatDateTime(booking.pickupAt)}. ` +
    `Pickup OTP: ${booking.pickupOtp || "----"}. Ref #${bookingRef}.`;

  if (!client) {
    console.log(`[notify] Twilio not configured — would SMS ${booking.userSnapshot.phone}: ${body}`);
    return;
  }

  await client.messages.create({
    from: process.env.TWILIO_PHONE_NUMBER,
    to: `+91${booking.userSnapshot.phone}`,
    body,
  });
}

// Fire-and-forget from the confirm/webhook handlers — never let a slow or
// failing email/SMS provider delay or break the booking confirmation itself.
async function sendBookingConfirmationNotifications(booking) {
  const user = await User.findById(booking.userId).select("email").lean();
  const results = await Promise.allSettled([sendBookingConfirmationEmail(booking, user), sendBookingConfirmationSms(booking)]);
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`[notify] ${i === 0 ? "Email" : "SMS"} failed for booking ${booking._id}:`, r.reason?.message || r.reason);
    }
  });
}

module.exports = { sendBookingConfirmationNotifications };
