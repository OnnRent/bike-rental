const User = require("../models/User");
const Location = require("../models/Location");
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

const RESEND_API_URL = "https://api.resend.com/emails";

// Railway (and most PaaS hosts) block outbound raw SMTP entirely (verified:
// ports 25/465/587 all ENETUNREACH/ETIMEDOUT there, while plain HTTPS works
// fine) — so email goes out over Resend's HTTPS API instead of SMTP/
// nodemailer. `attachments[].content` must be base64, per Resend's API.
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

// Ops number that gets a copy of every booking-confirmed WhatsApp alert
// alongside the shop owner, regardless of which Location the booking is at.
const OPS_ALERT_PHONE = "8279633261";

// Location has no phone field of its own — the "shop owner" is the User
// (role: shop_owner) referenced by Location.createdBy, and that User's phone
// is what gets the confirmation alert.
async function getShopOwnerPhone(shopId) {
  if (!shopId) return null;
  const location = await Location.findById(shopId).select("createdBy").lean();
  if (!location?.createdBy) return null;
  const owner = await User.findById(location.createdBy).select("phone").lean();
  return owner?.phone || null;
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
  if (!process.env.RESEND_API_KEY) {
    console.log(`[notify] Resend not configured — skipping confirmation email for booking ${booking._id}`);
    return;
  }
  if (!user?.email) {
    console.log(`[notify] No email on file for user ${booking.userId} — skipping confirmation email`);
    return;
  }

  const bookingRef = booking._id.toString().slice(-6).toUpperCase();
  const pdfBuffer = await buildBookingPdf(booking);

  await sendViaResend({
    to: user.email,
    subject: `Booking Confirmed — ${booking.vehicleSnapshot.name} (#${bookingRef})`,
    html: confirmationEmailHtml(booking, bookingRef),
    attachments: [{ filename: `ONNRENT-Booking-${bookingRef}.pdf`, content: pdfBuffer }],
  });
}

function returnCompletionEmailHtml(booking, bookingRef) {
  const r = booking.return;
  const isRefund = r.netSettlement >= 0;
  const chargeRows = r.charges.length
    ? r.charges
        .map(
          (c) =>
            `<tr><td style="padding:4px 0; color:#5B6072;">${c.label}</td><td style="padding:4px 0; text-align:right;">Rs. ${c.amount.toLocaleString("en-IN")}</td></tr>`,
        )
        .join("")
    : `<tr><td style="padding:4px 0; color:#5B6072;" colspan="2">No extra charges — everything checked out clean.</td></tr>`;

  return `
    <div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <div style="background:#1A4BD1; color:#fff; padding:20px 24px; border-radius:12px 12px 0 0;">
        <h1 style="margin:0; font-size:18px;">ONNRENT</h1>
        <p style="margin:4px 0 0; font-size:13px; opacity:0.9;">Trip Completed</p>
      </div>
      <div style="border:1px solid #E3E6EF; border-top:none; border-radius:0 0 12px 12px; padding:24px;">
        <p style="font-size:15px; color:#141B2B;">Your rental of <strong>${booking.vehicleSnapshot.name}</strong> from <strong>${booking.shopSnapshot.shopName}</strong> is complete. Here's your final settlement.</p>
        <table style="width:100%; font-size:13px; color:#141B2B; border-collapse:collapse; margin:16px 0;">
          <tr><td style="padding:4px 0; color:#5B6072;">Booking Ref</td><td style="padding:4px 0; text-align:right;">#${bookingRef}</td></tr>
          <tr><td style="padding:4px 0; color:#5B6072;">Returned</td><td style="padding:4px 0; text-align:right;">${formatDateTime(r.completedAt)}</td></tr>
        </table>
        <p style="margin:0 0 8px; font-size:11px; color:#5B6072; text-transform:uppercase; letter-spacing:0.4px;">Itemized Charges</p>
        <table style="width:100%; font-size:13px; color:#141B2B; border-collapse:collapse;">
          ${chargeRows}
          <tr><td style="padding:8px 0 4px; font-weight:700; border-top:1px solid #E3E6EF;">Total Extra Charges</td><td style="padding:8px 0 4px; text-align:right; font-weight:700; border-top:1px solid #E3E6EF;">Rs. ${r.extraPaymentTotal.toLocaleString("en-IN")}</td></tr>
        </table>
        <div style="background:${isRefund ? "#EAF7ED" : "#FDECEC"}; border-radius:10px; padding:14px 16px; margin:16px 0;">
          <p style="margin:0; font-size:11px; color:#5B6072; text-transform:uppercase; letter-spacing:0.4px;">${isRefund ? "Refundable to You" : "Additional Amount Collected"}</p>
          <p style="margin:4px 0 0; font-size:22px; font-weight:700; color:${isRefund ? "#0A7A2F" : "#BA1A1A"};">Rs. ${Math.abs(r.netSettlement).toLocaleString("en-IN")}</p>
          <p style="margin:4px 0 0; font-size:11px; color:#5B6072;">Security deposit held: Rs. ${booking.pricing.deposit.toLocaleString("en-IN")}</p>
        </div>
        <p style="font-size:12px; color:#5B6072; margin-top:20px;">Thanks for riding with ONNRENT. Full details are in the attached PDF.</p>
      </div>
    </div>
  `;
}

async function sendReturnCompletionEmail(booking, user) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[notify] Resend not configured — skipping return-completion email for booking ${booking._id}`);
    return;
  }
  if (!user?.email) {
    console.log(`[notify] No email on file for user ${booking.userId} — skipping return-completion email`);
    return;
  }

  const bookingRef = booking._id.toString().slice(-6).toUpperCase();

  // No PDF attachment here — buildBookingPdf renders the pickup-time booking
  // voucher (rental total, pickup details), not the return/settlement
  // numbers, so attaching it to a "trip completed" email would show the
  // wrong document. The settlement breakdown is fully in the email body.
  await sendViaResend({
    to: user.email,
    subject: `Trip Completed — ${booking.vehicleSnapshot.name} (#${bookingRef})`,
    html: returnCompletionEmailHtml(booking, bookingRef),
  });
}

// Fire-and-forget from completeReturn — email only for now, same as the
// confirmation/cancellation notifications never blocking the actual action.
async function sendReturnCompletionNotifications(booking) {
  const user = await User.findById(booking.userId).select("email").lean();
  const result = await Promise.allSettled([sendReturnCompletionEmail(booking, user)]);
  if (result[0].status === "rejected") {
    console.error(`[notify] Return-completion email failed for booking ${booking._id}:`, result[0].reason?.message || result[0].reason);
  }
}

// Not called anymore — booking confirmation now goes out via email (Resend)
// + WhatsApp (static template, see sendBookingConfirmationWa) instead of SMS.
// Kept, not deleted, in case MSG91 SMS is wanted again later.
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

  const shopOwnerPhone = await getShopOwnerPhone(booking.shopId);
  // De-duped so the shop owner/ops number never gets the same alert twice
  // (e.g. a shop owner's own phone happens to match OPS_ALERT_PHONE).
  const recipients = [...new Set([booking.userSnapshot.phone, shopOwnerPhone, OPS_ALERT_PHONE].filter(Boolean))];

  // Fully static body (no {{n}} variables) — MSG91_WA_BOOKING_CONFIRMED_TEMPLATE
  // must be created with NO body placeholders, just a Document header. All the
  // booking-specific detail (OTP, vehicle, pickup time, ref) lives in the
  // attached PDF instead, since Meta kept rejecting the dynamic-variable
  // version's category classification.
  const results = await Promise.allSettled(
    recipients.map((phone) =>
      sendBookingConfirmationWhatsApp(phone, {
        documentLink: documentLink || undefined,
        documentFilename: `ONNRENT-Booking-${bookingRef}.pdf`,
      }),
    ),
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`[notify] Confirmation WhatsApp to ${recipients[i]} failed for booking ${booking._id}:`, r.reason?.message || r.reason);
    }
  });
}

// Fire-and-forget from the confirm/webhook handlers — never let a slow or
// failing email/WhatsApp provider delay or break the booking confirmation
// itself. SMS is no longer sent here (see sendBookingConfirmationSms above).
async function sendBookingConfirmationNotifications(booking) {
  const user = await User.findById(booking.userId).select("email").lean();
  const results = await Promise.allSettled([sendBookingConfirmationEmail(booking, user), sendBookingConfirmationWa(booking)]);
  const labels = ["Email", "WhatsApp"];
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

  const documentLink = buildPublicInvoiceLink(booking);

  // Fully static body (no {{n}} variables) — same reasoning as the
  // confirmation template. Refund status specifics (refunded vs. not) are no
  // longer in the WhatsApp text at all since a static template can't carry
  // per-booking detail; that distinction is only in the cancellation email.
  await sendBookingCancellationWhatsApp(booking.userSnapshot.phone, {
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
  sendReturnCompletionNotifications,
};
