const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false },
);

const chargeLineSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const checklistItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    checked: { type: Boolean, default: false },
  },
  { _id: false },
);

const bookingSchema = new mongoose.Schema(
  {
    // Scope + parties. shopId on every tenant document, per project convention.
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Location", required: true, index: true },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // Snapshots — copied at booking time so later catalogue/profile edits never
    // rewrite booking history (matches how Vehicle listings already snapshot).
    shopSnapshot: {
      shopName: String,
      city: String,
      state: String,
    },
    vehicleSnapshot: {
      name: String,
      brand: String,
      category: String,
      spec: String,
      transmission: String,
      image: { type: String, default: null }, // vehicle.images[0] at booking time
      plate: { type: String, default: null }, // filled in at pickup once assigned
    },
    userSnapshot: {
      name: String,
      phone: String,
    },

    // Schedule
    pickupAt: { type: Date, required: true },
    returnAt: { type: Date, required: true },

    // Pricing snapshot, copied from the shop's Vehicle listing at hold time.
    pricing: {
      dailyRate: { type: Number, required: true, min: 0 },
      weeklyDiscount: { type: Number, default: 0, min: 0, max: 100 },
      deposit: { type: Number, default: 0, min: 0 },
      minDurationHours: { type: Number, default: 4 },
      extraHourRate: { type: Number, default: 0, min: 0 },
      estimatedAmount: { type: Number, required: true, min: 0 }, // pre-tax rental estimate at hold time
    },

    payment: {
      method: { type: String, enum: ["cash", "online", null], default: null },
      // refund_pending = refund accepted by Razorpay but not yet confirmed
      // complete; refunded/refund_failed are set only by the webhook (the
      // API call accepting a refund doesn't mean it actually completed).
      status: { type: String, enum: ["pending", "paid", "refund_pending", "refunded", "refund_failed"], default: "pending" },
      reference: { type: String, default: null }, // Razorpay payment id once paid
      providerOrderId: { type: String, default: null }, // Razorpay order id, set when checkout is initiated
      refundReference: { type: String, default: null }, // Razorpay refund id, set once a cancellation refund is initiated
    },

    // Generated at confirm time, shown to the rider, and read aloud/typed by
    // the shop owner at pickup to verify identity — not a login credential,
    // so it's stored plain rather than hashed.
    pickupOtp: { type: String, default: null },

    // hold(10 min) -> confirmed -> active(pickup) -> completed(return).
    // hold -> expired. confirmed -> cancelled. Only hold/confirmed/active
    // occupy inventory (checked by the overlap query in the controller).
    status: {
      type: String,
      enum: ["hold", "confirmed", "active", "completed", "expired", "cancelled"],
      default: "hold",
      index: true,
    },
    holdExpiresAt: { type: Date, default: null },
    // Set once the T-1-hour pickup reminder has gone out, so the reminder
    // job (which polls on a timer, not a one-shot queue) never double-sends.
    pickupReminderSentAt: { type: Date, default: null },

    pickup: {
      completedAt: { type: Date, default: null },
      odometerIn: { type: Number, default: null },
      fuelInPercent: { type: Number, default: null },
      plateVerified: { type: String, default: null },
      licenseVerified: { type: Boolean, default: false },
      photos: { type: [String], default: () => [null, null, null, null] },
      checklist: { type: [checklistItemSchema], default: [] },
    },

    // extraPayment is always written on return, even at ₹0 — never omitted.
    return: {
      completedAt: { type: Date, default: null },
      odometerOut: { type: Number, default: null },
      fuelOutPercent: { type: Number, default: null },
      kmTraveled: { type: Number, default: null },
      freeKmLimit: { type: Number, default: null },
      overageKm: { type: Number, default: null },
      charges: { type: [chargeLineSchema], default: [] },
      extraPaymentTotal: { type: Number, default: null },
      netSettlement: { type: Number, default: null }, // deposit - extraPaymentTotal; + = refund, - = additional collection
      checklist: { type: [checklistItemSchema], default: [] },
    },

    events: { type: [eventSchema], default: [] },
  },
  { timestamps: true },
);

// Powers the overlap check (same shop + vehicle model, over a time window)
// and the shop-scoped stats/list endpoints.
bookingSchema.index({ shopId: 1, vehicleId: 1, status: 1, pickupAt: 1, returnAt: 1 });
bookingSchema.index({ shopId: 1, status: 1, pickupAt: 1 });
bookingSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
