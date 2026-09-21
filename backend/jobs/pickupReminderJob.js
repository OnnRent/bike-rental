const Booking = require("../models/Booking");
const { sendPickupReminderNotification } = require("../services/bookingNotifications");

const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const REMINDER_LEAD_MS = 60 * 60 * 1000; // remind ~1 hour before pickup
const WINDOW_SLACK_MS = 5 * 60 * 1000; // +/- slack so the 5-min poll cadence never skips a booking between sweeps

async function runPickupReminderSweep() {
  const now = new Date();
  const windowStart = new Date(now.getTime() + REMINDER_LEAD_MS - WINDOW_SLACK_MS);
  const windowEnd = new Date(now.getTime() + REMINDER_LEAD_MS + WINDOW_SLACK_MS);

  const bookings = await Booking.find({
    status: "confirmed",
    pickupReminderSentAt: null,
    pickupAt: { $gte: windowStart, $lte: windowEnd },
  });

  for (const booking of bookings) {
    try {
      await sendPickupReminderNotification(booking);
    } catch (err) {
      // Leave pickupReminderSentAt unset so the next sweep retries this one.
      console.error(`[reminder] Pickup reminder failed for booking ${booking._id}:`, err.message);
      continue;
    }
    booking.pickupReminderSentAt = new Date();
    await booking.save();
  }
}

// Polling on a plain interval rather than a real job queue — there's no
// BullMQ/cron infra in this project yet, and at this scale a 5-minute sweep
// is cheap. pickupReminderSentAt (set only after a successful send) makes
// re-running the sweep on every tick safe — it can never double-send, and a
// failed send just gets retried on the next tick.
function startPickupReminderJob() {
  runPickupReminderSweep().catch((err) => console.error("[reminder] Initial sweep failed:", err.message));
  setInterval(() => {
    runPickupReminderSweep().catch((err) => console.error("[reminder] Sweep failed:", err.message));
  }, POLL_INTERVAL_MS);
}

module.exports = { startPickupReminderJob };
