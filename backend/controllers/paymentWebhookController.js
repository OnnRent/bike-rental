const crypto = require("crypto");
const Booking = require("../models/Booking");
const { sendBookingConfirmationNotifications } = require("../services/bookingNotifications");

async function handlePaymentCaptured(paymentEntity) {
  const booking = await Booking.findOne({ "payment.providerOrderId": paymentEntity.order_id });
  if (!booking) return;

  // Idempotent on providerPaymentId: already applied (by this webhook or the
  // client callback) — don't touch the booking again.
  if (booking.payment.reference === paymentEntity.id) return;

  if (booking.status === "hold" && booking.holdExpiresAt >= new Date()) {
    booking.status = "confirmed";
    booking.payment.method = "online";
    booking.payment.status = "paid";
    booking.payment.reference = paymentEntity.id;
    booking.pickupOtp = String(Math.floor(1000 + Math.random() * 9000));
    booking.events.push({ type: "BookingConfirmed", meta: { method: "online", via: "webhook" } });
    await booking.save();
    sendBookingConfirmationNotifications(booking).catch((err) => console.error(`[notify] Booking ${booking._id} notification error:`, err.message));
  }
}

// cancelBooking (bookingController) calls Razorpay's refund API synchronously
// to INITIATE a refund, but that call only means Razorpay accepted the
// request — not that money has actually reached the rider. These two events
// are what actually finalize payment.status, the same way payment.captured
// is what finalizes a booking's confirmation rather than the client callback.
async function handleRefundProcessed(refundEntity) {
  const booking = await Booking.findOne({ "payment.refundReference": refundEntity.id });
  if (!booking) return;
  if (booking.payment.status === "refunded") return; // already applied

  booking.payment.status = "refunded";
  booking.events.push({ type: "RefundProcessed", meta: { refundReference: refundEntity.id } });
  await booking.save();
}

async function handleRefundFailed(refundEntity) {
  const booking = await Booking.findOne({ "payment.refundReference": refundEntity.id });
  if (!booking) return;
  if (booking.payment.status === "refund_failed") return; // already applied

  // Surfaced nowhere else automatically today — this needs a human to look
  // at Razorpay's dashboard and retry/refund manually. Logged clearly since
  // there's no ops-alerting channel in this project yet.
  booking.payment.status = "refund_failed";
  booking.events.push({ type: "RefundFailed", meta: { refundReference: refundEntity.id } });
  await booking.save();
  console.error(`[refund] Refund ${refundEntity.id} FAILED for booking ${booking._id} — needs manual follow-up in the Razorpay dashboard.`);
}

// Razorpay retries this webhook until it gets a 200, so every branch below
// acks with 200 — the only thing that must never happen is applying the same
// event twice, which each handler above guards against.
async function handleRazorpayWebhook(req, res) {
  const signature = req.headers["x-razorpay-signature"];
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return res.status(400).json({ code: "WEBHOOK_NOT_CONFIGURED" });

  const rawBody = req.body; // express.raw() on this route keeps this a Buffer
  const expectedSignature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  if (expectedSignature !== signature) return res.status(400).json({ code: "INVALID_SIGNATURE" });

  let payload;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ code: "INVALID_PAYLOAD" });
  }

  try {
    if (payload.event === "payment.captured") {
      const paymentEntity = payload.payload?.payment?.entity;
      if (paymentEntity) await handlePaymentCaptured(paymentEntity);
    } else if (payload.event === "refund.processed") {
      const refundEntity = payload.payload?.refund?.entity;
      if (refundEntity) await handleRefundProcessed(refundEntity);
    } else if (payload.event === "refund.failed") {
      const refundEntity = payload.payload?.refund?.entity;
      if (refundEntity) await handleRefundFailed(refundEntity);
    }
  } catch (err) {
    // Non-200 on a real processing failure (e.g. a transient DB blip) so
    // Razorpay retries this same event later — each handler above is
    // idempotent, so a retry is always safe. Only genuinely unrecognized/
    // irrelevant events ack with 200 below.
    console.error(`[webhook] Error handling Razorpay event "${payload.event}":`, err.message);
    return res.status(500).json({ received: false });
  }

  res.status(200).json({ received: true });
}

module.exports = { handleRazorpayWebhook };
