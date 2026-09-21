const nodemailer = require("nodemailer");
const net = require("net");
const tls = require("tls");
const dns = require("dns");
const User = require("../models/User");
const { buildBookingPdf } = require("./bookingPdf");
const { signInvoiceLinkToken } = require("../utils/jwt");
const {
  isMsg91Configured,
  isMsg91WhatsAppConfigured,
  sendBookingConfirmationSms: sendMsg91BookingSms,
  sendBookingConfirmationWhatsApp,
  sendBookingCancellationWhatsApp,
  sendPickupReminderWhatsApp,
} = require("./msg91");

// Railway's container reports having an IPv6 interface (so nodemailer's own
// DNS logic treats IPv6 as "supported"), but there's no actual outbound IPv6
// route — and nodemailer's built-in resolver picks a RANDOM address out of
// the combined IPv4+IPv6 results for the SMTP host (e.g. Gmail), so it
// intermittently tries to connect over IPv6 and fails with ENETUNREACH.
// There's no plain "force IPv4" transport option in this nodemailer version,
// so we resolve the host ourselves via an explicit family-4 dns.lookup and
// hand nodemailer an already-connecting socket via its documented getSocket
// hook, sidestepping its internal resolver entirely.
function getSocketIPv4(options, callback) {
  dns.lookup(options.host, { family: 4 }, (err, address) => {
    if (err) return callback(err);
    const connectOptions = { host: address, port: options.port, servername: options.host };
    const socket = options.secure ? tls.connect(connectOptions) : net.connect(connectOptions);
    const onError = (socketErr) => callback(socketErr);
    socket.once("error", onError);
    socket.once(options.secure ? "secureConnect" : "connect", () => {
      socket.removeListener("error", onError);
      callback(null, { connection: socket });
    });
  });
}

// The mail client is built lazily, the same way the Razorpay client is in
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
      getSocket: getSocketIPv4,
    });
  }
  return mailTransporter;
}

function formatDateTime(value) {
  const d = new Date(value);
  return (
    d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) +
    ", " +
    d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
  );
}

// A booking's own invoice link, fetchable without a Bearer header — this is
// what gets attached as the WhatsApp message's document header. Requires
// PUBLIC_API_BASE_URL (the backend's own reachable HTTPS origin) since
// WhatsApp/MSG91's servers fetch this URL directly, not through our SPA.
function buildPublicInvoiceLink(booking) {
  if (!process.env.PUBLIC_API_BASE_URL) return null;
  const token = signInvoiceLinkToken(booking._id.toString());
  return `${process.env.PUBLIC_API_BASE_URL.replace(/\/$/, "")}/api/bookings/${booking._id}/invoice/public?token=${token}`;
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
  const bookingRef = booking._id.toString().slice(-6).toUpperCase();

  if (!isMsg91Configured()) {
    console.log(`[notify] MSG91 not configured — would SMS ${booking.userSnapshot.phone} for booking ${booking._id}`);
    return;
  }

  // Variable names (VEHICLE, SHOP, PICKUP, OTP, REF) must exactly match the
  // variables configured for MSG91_BOOKING_TEMPLATE_ID on the MSG91/DLT
  // dashboard.
  await sendMsg91BookingSms(booking.userSnapshot.phone, {
    VEHICLE: booking.vehicleSnapshot.name,
    SHOP: booking.shopSnapshot.shopName,
    PICKUP: formatDateTime(booking.pickupAt),
    OTP: booking.pickupOtp || "----",
    REF: bookingRef,
  });
}

async function sendBookingConfirmationWa(booking) {
  const bookingRef = booking._id.toString().slice(-6).toUpperCase();

  if (!isMsg91WhatsAppConfigured()) {
    console.log(`[notify] MSG91 WhatsApp not configured — would WhatsApp-confirm ${booking.userSnapshot.phone} for booking ${booking._id}`);
    return;
  }

  const documentLink = buildPublicInvoiceLink(booking);
  if (!documentLink) {
    console.log(`[notify] PUBLIC_API_BASE_URL not configured — sending confirmation WhatsApp for booking ${booking._id} without the PDF`);
  }

  // Component keys (body_1, body_2, ...) must exactly match the placeholder
  // order configured for MSG91_WA_BOOKING_CONFIRMED_TEMPLATE on the MSG91
  // WhatsApp dashboard.
  await sendBookingConfirmationWhatsApp(booking.userSnapshot.phone, {
    bodyVariables: {
      body_1: { type: "text", value: booking.vehicleSnapshot.name },
      body_2: { type: "text", value: booking.shopSnapshot.shopName },
      body_3: { type: "text", value: formatDateTime(booking.pickupAt) },
      body_4: { type: "text", value: booking.pickupOtp || "----" },
      body_5: { type: "text", value: bookingRef },
    },
    documentLink: documentLink || undefined,
    documentFilename: `ONNRENT-Booking-${bookingRef}.pdf`,
  });
}

// Fire-and-forget from the confirm/webhook handlers — never let a slow or
// failing email/SMS/WhatsApp provider delay or break the booking
// confirmation itself.
async function sendBookingConfirmationNotifications(booking) {
  const user = await User.findById(booking.userId).select("email").lean();
  const results = await Promise.allSettled([
    sendBookingConfirmationEmail(booking, user),
    sendBookingConfirmationSms(booking),
    sendBookingConfirmationWa(booking),
  ]);
  const labels = ["Email", "SMS", "WhatsApp"];
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`[notify] ${labels[i]} failed for booking ${booking._id}:`, r.reason?.message || r.reason);
    }
  });
}

async function sendBookingCancellationWa(booking) {
  const bookingRef = booking._id.toString().slice(-6).toUpperCase();

  if (!isMsg91WhatsAppConfigured()) {
    console.log(`[notify] MSG91 WhatsApp not configured — would WhatsApp-cancel ${booking.userSnapshot.phone} for booking ${booking._id}`);
    return;
  }

  const refunded = ["refund_pending", "refunded"].includes(booking.payment.status);
  const documentLink = buildPublicInvoiceLink(booking);

  // Component keys must exactly match MSG91_WA_BOOKING_CANCELLED_TEMPLATE's
  // configured placeholders on the MSG91 WhatsApp dashboard.
  await sendBookingCancellationWhatsApp(booking.userSnapshot.phone, {
    bodyVariables: {
      body_1: { type: "text", value: booking.vehicleSnapshot.name },
      body_2: { type: "text", value: bookingRef },
      body_3: { type: "text", value: refunded ? "Your payment is being refunded to your original payment method." : "No refund is due for this booking." },
    },
    documentLink: documentLink || undefined,
    documentFilename: `ONNRENT-Booking-${bookingRef}.pdf`,
  });
}

// Fire-and-forget from cancelBooking — cancellation is WhatsApp-only for now
// (no cancellation email/SMS was requested), same never-block posture as
// the confirmation notifications.
async function sendBookingCancellationNotifications(booking) {
  const result = await Promise.allSettled([sendBookingCancellationWa(booking)]);
  if (result[0].status === "rejected") {
    console.error(`[notify] WhatsApp cancellation failed for booking ${booking._id}:`, result[0].reason?.message || result[0].reason);
  }
}

// Called by the pickup-reminder job (see jobs/pickupReminderJob.js) for each
// booking whose pickup is ~1 hour away. WhatsApp-only, same as cancellation.
async function sendPickupReminderNotification(booking) {
  const bookingRef = booking._id.toString().slice(-6).toUpperCase();

  if (!isMsg91WhatsAppConfigured()) {
    console.log(`[notify] MSG91 WhatsApp not configured — would WhatsApp pickup-remind ${booking.userSnapshot.phone} for booking ${booking._id}`);
    return;
  }

  // Component keys must exactly match MSG91_WA_PICKUP_REMINDER_TEMPLATE's
  // configured placeholders on the MSG91 WhatsApp dashboard.
  await sendPickupReminderWhatsApp(booking.userSnapshot.phone, {
    bodyVariables: {
      body_1: { type: "text", value: booking.vehicleSnapshot.name },
      body_2: { type: "text", value: booking.shopSnapshot.shopName },
      body_3: { type: "text", value: formatDateTime(booking.pickupAt) },
      body_4: { type: "text", value: bookingRef },
    },
  });
}

module.exports = {
  sendBookingConfirmationNotifications,
  sendBookingCancellationNotifications,
  sendPickupReminderNotification,
};
