const mongoose = require("mongoose");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const Location = require("../models/Location");
const User = require("../models/User");
const {
  sendBookingConfirmationNotifications,
  sendBookingCancellationNotifications,
  sendReturnCompletionNotifications,
} = require("../services/bookingNotifications");
const { buildBookingPdf } = require("../services/bookingPdf");
const { verifyInvoiceLinkToken } = require("../utils/jwt");

// Constructed lazily — the SDK throws immediately if key_id is empty, and we
// don't want a missing/not-yet-added Razorpay key to crash the whole server
// on boot for routes that have nothing to do with payments.
let razorpayClient = null;
function getRazorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw Object.assign(new Error("Razorpay isn't configured on this server yet"), { code: "RAZORPAY_NOT_CONFIGURED" });
  }
  if (!razorpayClient) {
    razorpayClient = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  }
  return razorpayClient;
}

const HOLD_MS = 10 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const OCCUPYING_STATUSES = ["hold", "confirmed", "active"];

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

// Hold bookings past their 10-minute window never got confirmed — flip them
// to "expired" lazily (no BullMQ/cron in this project yet) so they stop
// occupying inventory and stop showing as live holds.
async function expireStaleHolds(extraFilter = {}) {
  await Booking.updateMany(
    { status: "hold", holdExpiresAt: { $lt: new Date() }, ...extraFilter },
    { $set: { status: "expired" }, $push: { events: { type: "BookingExpired", at: new Date() } } },
  );
}

// shop_owner always gets their own shop; admin must supply shopId; user
// scoping is handled separately (by userId). Mirrors the same pattern used
// in vehicleController's resolveShopIdForRequest.
async function resolveOwnShopId(req) {
  if (req.auth.role === "admin") return null; // admin is not shop-scoped
  const user = await User.findById(req.auth.sub);
  if (!user || !user.shopId) return { error: { code: "NO_SHOP_ASSIGNED", message: "Your account isn't assigned to a shop hub" } };
  return { shopId: user.shopId };
}

// Powers the Walk-in Rent modal's fleet grid: for a given pickup/return
// window, how many units of each of the shop's listed vehicles are actually
// free — using the exact same overlap query createBooking uses to enforce
// it, so what's shown here is never more optimistic than what booking will
// actually allow.
async function getFleetAvailability(req, res, next) {
  try {
    let shopId;
    if (req.auth.role === "admin") {
      shopId = req.query.shopId;
      if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
        return res.status(422).json({ code: "INVALID_SHOP", message: "Provide a valid shopId" });
      }
    } else {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      shopId = resolved.shopId;
    }

    const pickup = new Date(req.query.pickupAt);
    const ret = new Date(req.query.returnAt);
    if (!req.query.pickupAt || !req.query.returnAt || Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime()) || ret <= pickup) {
      return res.status(422).json({ code: "INVALID_WINDOW", message: "Provide valid pickupAt and returnAt" });
    }

    await expireStaleHolds({ shopId });

    const filter = { "shops.shopId": shopId };
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: "i" } },
        { brand: { $regex: req.query.search, $options: "i" } },
      ];
    }

    const vehicles = await Vehicle.find(filter);
    const items = await Promise.all(
      vehicles.map(async (v) => {
        const listing = v.shops.find((s) => s.shopId.toString() === shopId.toString());
        const overlapCount = await Booking.countDocuments({
          shopId,
          vehicleId: v._id,
          status: { $in: OCCUPYING_STATUSES },
          pickupAt: { $lt: ret },
          returnAt: { $gt: pickup },
        });
        return {
          _id: v._id,
          name: v.name,
          brand: v.brand,
          category: v.category,
          spec: v.spec,
          specSub: v.specSub,
          transmission: v.transmission,
          images: v.images,
          dailyRate: listing.dailyRate,
          weeklyDiscount: listing.weeklyDiscount,
          deposit: listing.deposit,
          minDurationHours: listing.minDurationHours,
          extraHourRate: listing.extraHourRate,
          totalUnits: listing.quantity,
          availableUnits: Math.max(0, listing.quantity - overlapCount),
        };
      }),
    );

    res.json({ items, pickupAt: pickup, returnAt: ret });
  } catch (err) {
    next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const { shopId, vehicleId, pickupAt, returnAt } = req.body;
    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
      return res.status(422).json({ code: "INVALID_SHOP", message: "Provide a valid shopId" });
    }
    if (!vehicleId || !mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(422).json({ code: "INVALID_VEHICLE", message: "Provide a valid vehicleId" });
    }
    const pickup = new Date(pickupAt);
    const ret = new Date(returnAt);
    if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime()) || ret <= pickup) {
      return res.status(422).json({ code: "INVALID_WINDOW", message: "returnAt must be after pickupAt" });
    }
    if (pickup < new Date(Date.now() - 5 * 60 * 1000)) {
      return res.status(422).json({ code: "INVALID_WINDOW", message: "pickupAt can't be in the past" });
    }

    const [vehicle, shop, user] = await Promise.all([
      Vehicle.findById(vehicleId),
      Location.findById(shopId),
      User.findById(req.auth.sub),
    ]);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });
    if (!shop) return res.status(404).json({ code: "SHOP_NOT_FOUND", message: "Shop not found" });

    const listing = vehicle.shops.find((s) => s.shopId.toString() === shopId);
    if (!listing) return res.status(422).json({ code: "NOT_LISTED", message: "This vehicle isn't listed at that shop" });

    const durationHours = (ret - pickup) / (1000 * 60 * 60);
    if (durationHours < listing.minDurationHours) {
      return res.status(422).json({
        code: "BELOW_MIN_DURATION",
        message: `This shop requires a minimum booking of ${listing.minDurationHours} hours`,
      });
    }

    const days = Math.max(1, Math.ceil(durationHours / 24));
    const discountMultiplier = days >= 7 ? 1 - listing.weeklyDiscount / 100 : 1;
    const estimatedAmount = Math.round(days * listing.dailyRate * discountMultiplier);

    await expireStaleHolds({ shopId, vehicleId });

    const session = await mongoose.startSession();
    let booking;
    try {
      await session.withTransaction(async () => {
        const overlapCount = await Booking.countDocuments({
          shopId,
          vehicleId,
          status: { $in: OCCUPYING_STATUSES },
          pickupAt: { $lt: ret },
          returnAt: { $gt: pickup },
        }).session(session);

        if (overlapCount >= listing.quantity) {
          throw Object.assign(new Error("No units available for this window"), { code: "NO_AVAILABILITY" });
        }

        const [created] = await Booking.create(
          [
            {
              shopId,
              vehicleId,
              userId: req.auth.sub,
              shopSnapshot: { shopName: shop.shopName, city: shop.city, state: shop.state },
              vehicleSnapshot: {
                name: vehicle.name,
                brand: vehicle.brand,
                category: vehicle.category,
                spec: vehicle.spec,
                transmission: vehicle.transmission,
                image: vehicle.images?.[0] || null,
              },
              userSnapshot: { name: user?.name || null, phone: user?.phone },
              pickupAt: pickup,
              returnAt: ret,
              pricing: {
                dailyRate: listing.dailyRate,
                weeklyDiscount: listing.weeklyDiscount,
                deposit: listing.deposit,
                minDurationHours: listing.minDurationHours,
                extraHourRate: listing.extraHourRate,
                estimatedAmount,
              },
              status: "hold",
              holdExpiresAt: new Date(Date.now() + HOLD_MS),
              events: [{ type: "BookingHeld", by: req.auth.sub }],
            },
          ],
          { session },
        );
        booking = created;
      });
    } finally {
      session.endSession();
    }

    res.status(201).json(booking);
  } catch (err) {
    if (err.code === "NO_AVAILABILITY") {
      return res.status(409).json({ code: "NO_AVAILABILITY", message: "No units of this vehicle are free for the selected window" });
    }
    next(err);
  }
}

// Shop-owner-initiated walk-in booking: cash is collected at the desk in the
// same screen, so this skips the hold->pay flow entirely and creates the
// booking already "confirmed" with payment marked paid. Uses the same atomic
// overlap-check transaction as createBooking (HLD's double-booking rule).
async function createWalkInBooking(req, res, next) {
  try {
    const { vehicleId, userId, pickupAt, returnAt } = req.body;
    if (!vehicleId || !mongoose.Types.ObjectId.isValid(vehicleId)) {
      return res.status(422).json({ code: "INVALID_VEHICLE", message: "Provide a valid vehicleId" });
    }
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(422).json({ code: "INVALID_USER", message: "Provide a valid userId" });
    }
    const pickup = new Date(pickupAt);
    const ret = new Date(returnAt);
    if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime()) || ret <= pickup) {
      return res.status(422).json({ code: "INVALID_WINDOW", message: "returnAt must be after pickupAt" });
    }

    const resolved = await resolveOwnShopId(req);
    if (resolved.error) return res.status(422).json(resolved.error);
    const shopId = resolved.shopId;

    const [vehicle, shop, user] = await Promise.all([Vehicle.findById(vehicleId), Location.findById(shopId), User.findById(userId)]);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });
    if (!shop) return res.status(404).json({ code: "SHOP_NOT_FOUND", message: "Shop not found" });
    if (!user) return res.status(404).json({ code: "USER_NOT_FOUND", message: "Rider not found" });

    const listing = vehicle.shops.find((s) => s.shopId.toString() === shopId.toString());
    if (!listing) return res.status(422).json({ code: "NOT_LISTED", message: "This vehicle isn't listed at your shop" });

    const durationHours = (ret - pickup) / (1000 * 60 * 60);
    if (durationHours < listing.minDurationHours) {
      return res.status(422).json({
        code: "BELOW_MIN_DURATION",
        message: `This shop requires a minimum booking of ${listing.minDurationHours} hours`,
      });
    }

    const days = Math.max(1, Math.ceil(durationHours / 24));
    const discountMultiplier = days >= 7 ? 1 - listing.weeklyDiscount / 100 : 1;
    const estimatedAmount = Math.round(days * listing.dailyRate * discountMultiplier);

    await expireStaleHolds({ shopId, vehicleId });

    const session = await mongoose.startSession();
    let booking;
    try {
      await session.withTransaction(async () => {
        const overlapCount = await Booking.countDocuments({
          shopId,
          vehicleId,
          status: { $in: OCCUPYING_STATUSES },
          pickupAt: { $lt: ret },
          returnAt: { $gt: pickup },
        }).session(session);

        if (overlapCount >= listing.quantity) {
          throw Object.assign(new Error("No units available for this window"), { code: "NO_AVAILABILITY" });
        }

        const [created] = await Booking.create(
          [
            {
              shopId,
              vehicleId,
              userId,
              shopSnapshot: { shopName: shop.shopName, city: shop.city, state: shop.state },
              vehicleSnapshot: {
                name: vehicle.name,
                brand: vehicle.brand,
                category: vehicle.category,
                spec: vehicle.spec,
                transmission: vehicle.transmission,
                image: vehicle.images?.[0] || null,
              },
              userSnapshot: { name: user.name || null, phone: user.phone },
              pickupAt: pickup,
              returnAt: ret,
              pricing: {
                dailyRate: listing.dailyRate,
                weeklyDiscount: listing.weeklyDiscount,
                deposit: listing.deposit,
                minDurationHours: listing.minDurationHours,
                extraHourRate: listing.extraHourRate,
                estimatedAmount,
              },
              payment: { method: "cash", status: "paid" },
              pickupOtp: String(Math.floor(1000 + Math.random() * 9000)),
              status: "confirmed",
              events: [{ type: "BookingConfirmed", by: req.auth.sub, meta: { method: "cash", walkIn: true } }],
            },
          ],
          { session },
        );
        booking = created;
      });
    } finally {
      session.endSession();
    }

    res.status(201).json(booking);

    // A walk-in is created already-confirmed (no separate confirm step), so
    // this is the only point the rider ever gets notified — same
    // fire-and-forget posture as the online confirm path.
    sendBookingConfirmationNotifications(booking).catch((err) => console.error(`[notify] Booking ${booking._id} notification error:`, err.message));
  } catch (err) {
    if (err.code === "NO_AVAILABILITY") {
      return res.status(409).json({ code: "NO_AVAILABILITY", message: "No units of this vehicle are free for the selected window" });
    }
    next(err);
  }
}

// Called right before the Razorpay Checkout widget opens. Only the base
// rental (pricing.estimatedAmount) is charged — the deposit is collected at
// pickup, never through this order. providerOrderId is stored so the confirm
// step (and the webhook) can be sure a payment actually belongs to this hold.
async function createRazorpayOrder(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });
    if (booking.userId.toString() !== req.auth.sub) {
      return res.status(403).json({ code: "FORBIDDEN", message: "Not your booking" });
    }
    if (booking.status !== "hold") {
      return res.status(409).json({ code: "INVALID_STATE", message: `Booking is "${booking.status}", not "hold"` });
    }
    if (booking.holdExpiresAt < new Date()) {
      booking.status = "expired";
      booking.events.push({ type: "BookingExpired", at: new Date() });
      await booking.save();
      return res.status(409).json({ code: "HOLD_EXPIRED", message: "This hold has expired — start a new booking" });
    }

    const order = await getRazorpay().orders.create({
      amount: Math.round(booking.pricing.estimatedAmount * 100), // paise
      currency: "INR",
      receipt: booking._id.toString(),
      notes: { bookingId: booking._id.toString() },
    });

    booking.payment.providerOrderId = order.id;
    await booking.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      bookingId: booking._id,
      vehicleName: booking.vehicleSnapshot.name,
      userName: booking.userSnapshot.name,
      userPhone: booking.userSnapshot.phone,
    });
  } catch (err) {
    if (err.code === "RAZORPAY_NOT_CONFIGURED") {
      return res.status(503).json({ code: "RAZORPAY_NOT_CONFIGURED", message: "Online payments aren't set up yet — add RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET on the server" });
    }
    if (err.statusCode) {
      return res.status(502).json({ code: "RAZORPAY_ERROR", message: err.error?.description || "Could not start the payment. Please try again." });
    }
    next(err);
  }
}

async function confirmBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });
    if (req.auth.role !== "admin" && booking.userId.toString() !== req.auth.sub) {
      return res.status(403).json({ code: "FORBIDDEN", message: "Not your booking" });
    }
    if (booking.status !== "hold") {
      return res.status(409).json({ code: "INVALID_STATE", message: `Booking is "${booking.status}", not "hold"` });
    }
    if (booking.holdExpiresAt < new Date()) {
      booking.status = "expired";
      booking.events.push({ type: "BookingExpired", at: new Date() });
      await booking.save();
      return res.status(409).json({ code: "HOLD_EXPIRED", message: "This hold has expired — start a new booking" });
    }

    const { method, razorpayPaymentId, razorpayOrderId, razorpaySignature } = req.body;

    if (method === "online") {
      if (!razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
        return res.status(422).json({ code: "MISSING_PAYMENT_DETAILS", message: "Razorpay payment details are required to confirm an online booking" });
      }
      if (booking.payment.providerOrderId !== razorpayOrderId) {
        return res.status(422).json({ code: "ORDER_MISMATCH", message: "This payment doesn't match the current booking" });
      }
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");
      if (expectedSignature !== razorpaySignature) {
        return res.status(402).json({ code: "PAYMENT_VERIFICATION_FAILED", message: "This payment could not be verified" });
      }
      // Same dedupe guard the webhook uses — a captured payment can only ever confirm one booking.
      const alreadyUsed = await Booking.findOne({ "payment.reference": razorpayPaymentId, _id: { $ne: booking._id } });
      if (alreadyUsed) {
        return res.status(409).json({ code: "PAYMENT_ALREADY_USED", message: "This payment has already been applied to another booking" });
      }
    }

    booking.status = "confirmed";
    booking.payment.method = method === "online" ? "online" : "cash";
    booking.payment.status = method === "online" ? "paid" : "pending";
    if (method === "online") booking.payment.reference = razorpayPaymentId;
    booking.pickupOtp = String(Math.floor(1000 + Math.random() * 9000));
    booking.events.push({ type: "BookingConfirmed", by: req.auth.sub, meta: { method: booking.payment.method } });
    await booking.save();
    res.json(booking);

    // Fire-and-forget: the rider already has their response, an email/SMS
    // provider being slow or unconfigured must never hold up the confirm call.
    sendBookingConfirmationNotifications(booking).catch((err) => console.error(`[notify] Booking ${booking._id} notification error:`, err.message));
  } catch (err) {
    next(err);
  }
}

async function completePickup(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });

    if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      if (booking.shopId.toString() !== resolved.shopId.toString()) {
        return res.status(403).json({ code: "FORBIDDEN", message: "Not your shop's booking" });
      }
    } else if (req.auth.role !== "admin") {
      return res.status(403).json({ code: "FORBIDDEN", message: "You don't have access to this resource" });
    }

    if (booking.status !== "confirmed") {
      return res.status(409).json({ code: "INVALID_STATE", message: `Booking is "${booking.status}", not "confirmed"` });
    }

    const { odometerIn, fuelInPercent, plateVerified, licenseVerified, photos, checklist } = req.body;
    if (!licenseVerified) {
      return res.status(422).json({ code: "LICENSE_NOT_VERIFIED", message: "Driving license must be verified before pickup" });
    }
    if (odometerIn === undefined || Number.isNaN(Number(odometerIn))) {
      return res.status(422).json({ code: "INVALID_ODOMETER", message: "odometerIn is required" });
    }

    booking.pickup = {
      completedAt: new Date(),
      odometerIn: Number(odometerIn),
      fuelInPercent: fuelInPercent !== undefined ? Number(fuelInPercent) : null,
      plateVerified: plateVerified || null,
      licenseVerified: true,
      photos: Array.isArray(photos) ? [...photos, null, null, null, null].slice(0, 4) : booking.pickup.photos,
      checklist: Array.isArray(checklist) ? checklist : [],
    };
    if (plateVerified) booking.vehicleSnapshot.plate = plateVerified;
    booking.status = "active";
    booking.events.push({ type: "PickupDone", by: req.auth.sub });
    await booking.save();
    res.json(booking);
  } catch (err) {
    next(err);
  }
}

async function completeReturn(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });

    if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      if (booking.shopId.toString() !== resolved.shopId.toString()) {
        return res.status(403).json({ code: "FORBIDDEN", message: "Not your shop's booking" });
      }
    } else if (req.auth.role !== "admin") {
      return res.status(403).json({ code: "FORBIDDEN", message: "You don't have access to this resource" });
    }

    if (booking.status !== "active") {
      return res.status(409).json({ code: "INVALID_STATE", message: `Booking is "${booking.status}", not "active"` });
    }

    const { odometerOut, fuelOutPercent, charges, checklist, freeKmLimitOverride } = req.body;
    const odoOut = Number(odometerOut);
    if (!Number.isFinite(odoOut) || odoOut < booking.pickup.odometerIn) {
      return res.status(422).json({ code: "INVALID_ODOMETER", message: "odometerOut must be >= odometerIn" });
    }

    // Server-derived, never trusts client math for the distance figures —
    // only the itemized charge amounts come from the shop owner's input.
    const kmTraveled = odoOut - booking.pickup.odometerIn;
    const days = Math.max(1, Math.ceil((booking.returnAt - booking.pickupAt) / (1000 * 60 * 60 * 24)));
    const freeKmLimit = Number.isFinite(Number(freeKmLimitOverride)) ? Number(freeKmLimitOverride) : days * 125;
    const overageKm = Math.max(0, kmTraveled - freeKmLimit);

    const chargeLines = Array.isArray(charges)
      ? charges.map((c) => ({ key: c.key, label: c.label, amount: Math.max(0, Number(c.amount) || 0) }))
      : [];
    const extraPaymentTotal = chargeLines.reduce((sum, c) => sum + c.amount, 0); // always written, even 0
    const netSettlement = booking.pricing.deposit - extraPaymentTotal;

    booking.return = {
      completedAt: new Date(),
      odometerOut: odoOut,
      fuelOutPercent: fuelOutPercent !== undefined ? Number(fuelOutPercent) : null,
      kmTraveled,
      freeKmLimit,
      overageKm,
      charges: chargeLines,
      extraPaymentTotal,
      netSettlement,
      checklist: Array.isArray(checklist) ? checklist : [],
    };
    booking.status = "completed";
    booking.events.push({ type: "ReturnDone", by: req.auth.sub, meta: { extraPaymentTotal, netSettlement } });
    await booking.save();
    res.json(booking);

    // Fire-and-forget, same posture as the other notifications — the final
    // settlement receipt never blocks the return response.
    sendReturnCompletionNotifications(booking).catch((err) =>
      console.error(`[notify] Booking ${booking._id} return-completion notification error:`, err.message),
    );
  } catch (err) {
    next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });

    if (req.auth.role === "admin") {
      // allowed
    } else if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      if (booking.shopId.toString() !== resolved.shopId.toString()) {
        return res.status(403).json({ code: "FORBIDDEN", message: "Not your shop's booking" });
      }
    } else if (booking.userId.toString() !== req.auth.sub) {
      return res.status(403).json({ code: "FORBIDDEN", message: "Not your booking" });
    }

    if (!["hold", "confirmed"].includes(booking.status)) {
      return res.status(409).json({ code: "INVALID_STATE", message: `Booking is "${booking.status}" and can't be cancelled` });
    }

    // Only an online payment that actually captured money needs a refund —
    // cash was never collected, and a "hold" never took a payment either.
    let refund = null;
    if (booking.payment.method === "online" && booking.payment.status === "paid" && booking.payment.reference) {
      try {
        refund = await getRazorpay().payments.refund(booking.payment.reference, {
          speed: "optimum",
          notes: { bookingId: booking._id.toString(), reason: "Booking cancelled" },
        });
      } catch (err) {
        // Don't cancel a paid booking if we can't confirm the refund was
        // even initiated — that would leave the rider's money stuck with no
        // record of it. Surface the failure instead so it can be retried.
        if (err.code === "RAZORPAY_NOT_CONFIGURED") {
          return res.status(503).json({ code: "RAZORPAY_NOT_CONFIGURED", message: "Refunds aren't set up yet — add RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET on the server" });
        }
        return res.status(502).json({
          code: "REFUND_FAILED",
          message: err.error?.description || "Couldn't initiate the refund, so the booking wasn't cancelled. Please try again.",
        });
      }
      // Razorpay's refund response already says "processed" for an instant
      // (optimum-speed) refund — use that as the immediate best guess, but
      // the refund.processed/refund.failed webhook (paymentWebhookController)
      // is what actually finalizes this, the same way payment confirmation
      // trusts the webhook over the synchronous call.
      booking.payment.status = refund.status === "processed" ? "refunded" : "refund_pending";
      booking.payment.refundReference = refund.id;
    }

    booking.status = "cancelled";
    booking.events.push({
      type: "BookingCancelled",
      by: req.auth.sub,
      meta: refund ? { refunded: true, refundReference: refund.id } : undefined,
    });
    await booking.save();
    res.json(booking);

    // Fire-and-forget, same as the confirmation notifications — never hold
    // up the cancel response for a slow/unconfigured WhatsApp provider.
    sendBookingCancellationNotifications(booking).catch((err) =>
      console.error(`[notify] Booking ${booking._id} cancellation notification error:`, err.message),
    );
  } catch (err) {
    next(err);
  }
}

async function getBookings(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const { status, tab, search, shopId: queryShopId, pickupFrom, pickupTo } = req.query;

    const filter = {};
    if (req.auth.role === "admin") {
      if (queryShopId) filter.shopId = queryShopId;
    } else if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      filter.shopId = resolved.shopId;
    } else {
      filter.userId = req.auth.sub;
    }

    await expireStaleHolds(filter.shopId ? { shopId: filter.shopId } : {});

    // Tabs are a pure status filter — "today"/"tomorrow"/"this weekend" are
    // handled below as an independent pickupAt range so the two dimensions
    // (status, pickup date) combine freely instead of being baked together.
    if (status) {
      filter.status = status;
    } else if (tab === "upcoming") {
      filter.status = "confirmed";
    } else if (tab === "active") {
      filter.status = "active";
    } else if (tab === "completed") {
      filter.status = "completed";
    }
    // tab === "all" (or omitted): no status filter.

    if (pickupFrom && pickupTo) {
      const from = new Date(pickupFrom);
      const to = new Date(pickupTo);
      if (!Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime())) {
        filter.pickupAt = { $gte: from, $lte: to };
      }
    }

    if (search) {
      filter.$and = (filter.$and || []).concat({
        $or: [
          { "userSnapshot.name": { $regex: search, $options: "i" } },
          { "userSnapshot.phone": { $regex: search, $options: "i" } },
          { "vehicleSnapshot.name": { $regex: search, $options: "i" } },
        ],
      });
    }

    const [items, total] = await Promise.all([
      Booking.find(filter)
        .sort({ pickupAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Booking.countDocuments(filter),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    next(err);
  }
}

async function getBookingById(req, res, next) {
  try {
    // dlNumber/dlVerified populated so the shop-side pickup inspection can
    // show what's on file for the physical DL check at handover.
    const booking = await Booking.findById(req.params.id).populate("userId", "dlNumber dlVerified");
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });

    if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      if (booking.shopId.toString() !== resolved.shopId.toString()) {
        return res.status(403).json({ code: "FORBIDDEN", message: "Not your shop's booking" });
      }
    } else if (req.auth.role === "user" && booking.userId.toString() !== req.auth.sub) {
      return res.status(403).json({ code: "FORBIDDEN", message: "Not your booking" });
    }

    res.json(booking);
  } catch (err) {
    next(err);
  }
}

// Same PDF the confirmation email attaches — regenerated on demand rather
// than stored, so it always reflects the booking's current state (e.g. the
// plate once pickup is done).
async function downloadBookingInvoice(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });

    if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      if (booking.shopId.toString() !== resolved.shopId.toString()) {
        return res.status(403).json({ code: "FORBIDDEN", message: "Not your shop's booking" });
      }
    } else if (req.auth.role === "user" && booking.userId.toString() !== req.auth.sub) {
      return res.status(403).json({ code: "FORBIDDEN", message: "Not your booking" });
    }

    if (!["confirmed", "active", "completed"].includes(booking.status)) {
      return res.status(409).json({ code: "INVALID_STATE", message: "Invoice is only available once a booking is confirmed" });
    }

    const bookingRef = booking._id.toString().slice(-6).toUpperCase();
    const pdfBuffer = await buildBookingPdf(booking);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="ONNRENT-Booking-${bookingRef}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

// No Bearer auth — this is what WhatsApp/MSG91's servers fetch the invoice
// document from when a confirmation/cancellation message attaches it, since
// they can't send our Authorization header. Scoped to one booking via a
// signed, short-lived token (see utils/jwt.js signInvoiceLinkToken) instead
// of the session auth the regular /invoice route requires.
async function downloadBookingInvoicePublic(req, res, next) {
  try {
    const { token } = req.query;
    if (!token) return res.status(401).json({ code: "UNAUTHENTICATED", message: "Missing token" });

    let payload;
    try {
      payload = verifyInvoiceLinkToken(token);
    } catch {
      return res.status(401).json({ code: "UNAUTHENTICATED", message: "Invalid or expired invoice link" });
    }
    if (payload.bookingId !== req.params.id) {
      return res.status(403).json({ code: "FORBIDDEN", message: "This link doesn't match the requested booking" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ code: "NOT_FOUND", message: "Booking not found" });

    const bookingRef = booking._id.toString().slice(-6).toUpperCase();
    const pdfBuffer = await buildBookingPdf(booking);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="ONNRENT-Booking-${bookingRef}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

// Powers the Bookings page's 4 stat cards: Total Bookings (+trend), Active
// Rentals, Today's Pickups (+completed), Pending Returns (+overdue).
async function getBookingStats(req, res, next) {
  try {
    let shopId = null;
    if (req.auth.role === "admin") {
      shopId = req.query.shopId || null;
    } else if (req.auth.role === "shop_owner") {
      const resolved = await resolveOwnShopId(req);
      if (resolved.error) return res.status(422).json(resolved.error);
      shopId = resolved.shopId;
    } else {
      return res.status(403).json({ code: "FORBIDDEN", message: "You don't have access to this resource" });
    }

    const base = shopId ? { shopId } : {};
    await expireStaleHolds(base);

    const now = new Date();
    const startOfThisWeek = new Date(now - WEEK_MS);
    const startOfLastWeek = new Date(now - 2 * WEEK_MS);
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const [totalBookings, thisWeekCount, lastWeekCount, activeRentals, todaysPickupsScheduled, todaysPickupsCompleted, pendingReturns, overdueReturns] =
      await Promise.all([
        Booking.countDocuments({ ...base, status: { $ne: "expired" } }),
        Booking.countDocuments({ ...base, createdAt: { $gte: startOfThisWeek } }),
        Booking.countDocuments({ ...base, createdAt: { $gte: startOfLastWeek, $lt: startOfThisWeek } }),
        Booking.countDocuments({ ...base, status: "active" }),
        Booking.countDocuments({ ...base, pickupAt: { $gte: todayStart, $lte: todayEnd }, status: { $in: ["confirmed", "active", "completed"] } }),
        Booking.countDocuments({ ...base, "pickup.completedAt": { $gte: todayStart, $lte: todayEnd } }),
        Booking.countDocuments({ ...base, status: "active" }),
        Booking.countDocuments({ ...base, status: "active", returnAt: { $lt: now } }),
      ]);

    const trendPercent = lastWeekCount ? Math.round(((thisWeekCount - lastWeekCount) / lastWeekCount) * 1000) / 10 : thisWeekCount ? 100 : 0;

    res.json({
      totalBookings: { value: totalBookings, trendPercent },
      activeRentals: { value: activeRentals },
      todaysPickups: { value: todaysPickupsScheduled, completed: todaysPickupsCompleted },
      pendingReturns: { value: pendingReturns, overdue: overdueReturns },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getFleetAvailability,
  createBooking,
  createWalkInBooking,
  createRazorpayOrder,
  confirmBooking,
  completePickup,
  completeReturn,
  cancelBooking,
  getBookings,
  getBookingById,
  downloadBookingInvoice,
  downloadBookingInvoicePublic,
  getBookingStats,
};
