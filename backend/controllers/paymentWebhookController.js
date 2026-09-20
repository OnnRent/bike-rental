const crypto = require("crypto");
const Booking = require("../models/Booking");
const { sendBookingConfirmationNotifications } = require("../services/bookingNotifications");

// Safety net for the case where a rider pays and closes the tab before the
// Checkout success handler can call /bookings/:id/confirm. Razorpay retries
// this webhook until it gets a 200, so every branch below acks with 200 —
// the only thing that must never happen is confirming twice for one payment.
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

  if (payload.event !== "payment.captured") return res.status(200).json({ received: true });

  const paymentEntity = payload.payload?.payment?.entity;
  if (!paymentEntity) return res.status(200).json({ received: true });

  const booking = await Booking.findOne({ "payment.providerOrderId": paymentEntity.order_id });
  if (!booking) return res.status(200).json({ received: true });

  // Idempotent on providerPaymentId: already applied (by this webhook or the
  // client callback) — ack without touching the booking again.
  if (booking.payment.reference === paymentEntity.id) {
    return res.status(200).json({ received: true, alreadyProcessed: true });
  }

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

  res.status(200).json({ received: true });
}

module.exports = { handleRazorpayWebhook };
