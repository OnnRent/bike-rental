const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const User = require("../models/User");

const DAY_MS = 24 * 60 * 60 * 1000;
// Bookings that actually reached a real commercial outcome (paid/renting/settled) —
// hold (never confirmed) and expired (abandoned hold) never generated revenue.
const REVENUE_STATUSES = ["confirmed", "active", "completed"];

// shop_owner always gets their own shop; admin must supply ?shopId. Mirrors
// the same resolver pattern used in bookingController/vehicleController.
async function resolveShopScope(req) {
  if (req.auth.role === "admin") {
    const shopId = req.query.shopId;
    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
      return { error: { code: "INVALID_SHOP", message: "Provide a valid shopId" } };
    }
    return { shopId };
  }
  const user = await User.findById(req.auth.sub);
  if (!user || !user.shopId) {
    return { error: { code: "NO_SHOP_ASSIGNED", message: "Your account isn't assigned to a shop hub" } };
  }
  return { shopId: user.shopId.toString() };
}

function parseRange(req) {
  const to = req.query.to ? new Date(req.query.to) : new Date();
  const from = req.query.from ? new Date(req.query.from) : new Date(to.getTime() - 30 * DAY_MS);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
    return { error: { code: "INVALID_RANGE", message: "Provide a valid from/to range" } };
  }
  return { from, to };
}

function overlapDays(aStart, aEnd, bStart, bEnd) {
  const start = Math.max(aStart.getTime(), bStart.getTime());
  const end = Math.min(aEnd.getTime(), bEnd.getTime());
  return Math.max(0, (end - start) / DAY_MS);
}

// Powers the shop owner's Analytics page — revenue, fleet utilization and
// customer intelligence, all derived from this shop's own bookings/fleet.
// Every number here comes from real documents; nothing is mocked, and
// metrics we can't honestly derive (acquisition channel, CSAT, support
// tickets, rider demographics — none of that is tracked anywhere in the
// data model) are simply left out rather than faked.
async function getShopAnalytics(req, res, next) {
  try {
    const resolved = await resolveShopScope(req);
    if (resolved.error) return res.status(422).json(resolved.error);
    const shopId = resolved.shopId;

    const range = parseRange(req);
    if (range.error) return res.status(422).json(range.error);
    const { from, to } = range;
    const rangeDays = Math.max((to - from) / DAY_MS, 1 / 24);

    const prevTo = new Date(from.getTime());
    const prevFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));

    const [periodBookings, prevPeriodBookings, fleetVehicles, allTimeBookings, activeDepositAgg] = await Promise.all([
      Booking.find({ shopId, pickupAt: { $gte: from, $lt: to } }).lean(),
      Booking.find({ shopId, pickupAt: { $gte: prevFrom, $lt: prevTo } }).lean(),
      Vehicle.find({ "shops.shopId": shopId }).lean(),
      Booking.find({ shopId, status: { $in: REVENUE_STATUSES } })
        .select("userId userSnapshot pricing.estimatedAmount return.extraPaymentTotal return.completedAt pickupAt status")
        .lean(),
      Booking.aggregate([
        { $match: { shopId: new mongoose.Types.ObjectId(shopId), status: "active" } },
        { $group: { _id: null, total: { $sum: "$pricing.deposit" } } },
      ]),
    ]);

    // Bookings that occupy (or occupied) inventory overlapping the window —
    // used for utilization/idle math, independent of when they were picked up.
    const overlappingBookings = await Booking.find({
      shopId,
      status: { $in: REVENUE_STATUSES },
      pickupAt: { $lt: to },
      returnAt: { $gt: from },
    }).lean();

    // ---------------- Revenue ----------------
    const revenueBookings = periodBookings.filter((b) => REVENUE_STATUSES.includes(b.status));
    const ancillaryBookings = periodBookings.filter((b) => b.return?.completedAt);
    const rentalRevenue = revenueBookings.reduce((sum, b) => sum + (b.pricing?.estimatedAmount || 0), 0);
    const ancillaryRevenue = ancillaryBookings.reduce((sum, b) => sum + (b.return?.extraPaymentTotal || 0), 0);
    const grossRevenue = rentalRevenue + ancillaryRevenue;
    const bookingsCount = revenueBookings.length;
    const avgBookingValue = bookingsCount ? Math.round(grossRevenue / bookingsCount) : 0;

    const prevRevenueBookings = prevPeriodBookings.filter((b) => REVENUE_STATUSES.includes(b.status));
    const prevRentalRevenue = prevRevenueBookings.reduce((sum, b) => sum + (b.pricing?.estimatedAmount || 0), 0);
    const prevAncillaryRevenue = prevPeriodBookings
      .filter((b) => b.return?.completedAt)
      .reduce((sum, b) => sum + (b.return?.extraPaymentTotal || 0), 0);
    const prevGrossRevenue = prevRentalRevenue + prevAncillaryRevenue;
    const revenueTrendPercent = prevGrossRevenue
      ? Math.round(((grossRevenue - prevGrossRevenue) / prevGrossRevenue) * 1000) / 10
      : grossRevenue
        ? 100
        : 0;

    const totalUnits = fleetVehicles.reduce((sum, v) => {
      const listing = v.shops.find((s) => s.shopId.toString() === shopId.toString());
      return sum + (listing?.quantity || 0);
    }, 0);
    const revPAB = totalUnits > 0 ? Math.round(grossRevenue / (totalUnits * rangeDays)) : 0;

    const trendMap = new Map();
    for (const b of revenueBookings) {
      const day = new Date(b.pickupAt).toISOString().slice(0, 10);
      trendMap.set(day, (trendMap.get(day) || 0) + (b.pricing?.estimatedAmount || 0));
    }
    for (const b of ancillaryBookings) {
      const day = new Date(b.pickupAt).toISOString().slice(0, 10);
      trendMap.set(day, (trendMap.get(day) || 0) + (b.return?.extraPaymentTotal || 0));
    }
    const revenueTrend = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date, amount }));

    const categoryMap = new Map();
    for (const b of revenueBookings) {
      const cat = b.vehicleSnapshot?.category || "Other";
      const row = categoryMap.get(cat) || { category: cat, revenue: 0, bookings: 0 };
      row.revenue += b.pricing?.estimatedAmount || 0;
      row.bookings += 1;
      categoryMap.set(cat, row);
    }
    for (const b of ancillaryBookings) {
      const cat = b.vehicleSnapshot?.category || "Other";
      const row = categoryMap.get(cat);
      if (row) row.revenue += b.return?.extraPaymentTotal || 0;
    }
    const revenueByCategory = Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue);

    const chargeMap = new Map();
    for (const b of ancillaryBookings) {
      for (const c of b.return?.charges || []) {
        if (!c.amount) continue;
        const row = chargeMap.get(c.key) || { key: c.key, label: c.label, amount: 0, count: 0 };
        row.amount += c.amount;
        row.count += 1;
        chargeMap.set(c.key, row);
      }
    }
    const ancillaryBreakdown = Array.from(chargeMap.values()).sort((a, b) => b.amount - a.amount);

    const depositsCollected = revenueBookings.reduce((sum, b) => sum + (b.pricing?.deposit || 0), 0);
    const depositsRefunded = ancillaryBookings.reduce((sum, b) => sum + Math.max(0, b.return?.netSettlement || 0), 0);
    const depositsHeld = activeDepositAgg[0]?.total || 0;

    // ---------------- Fleet utilization ----------------
    const vehicleIdToCategory = new Map(fleetVehicles.map((v) => [v._id.toString(), v.category]));
    const categoryFleet = new Map();
    for (const v of fleetVehicles) {
      const listing = v.shops.find((s) => s.shopId.toString() === shopId.toString());
      categoryFleet.set(v.category, (categoryFleet.get(v.category) || 0) + (listing?.quantity || 0));
    }

    let bookedUnitDays = 0;
    const categoryBookedDays = new Map();
    for (const b of overlappingBookings) {
      const days = overlapDays(new Date(b.pickupAt), new Date(b.returnAt), from, to);
      bookedUnitDays += days;
      const cat = vehicleIdToCategory.get(b.vehicleId.toString()) || b.vehicleSnapshot?.category || "Other";
      categoryBookedDays.set(cat, (categoryBookedDays.get(cat) || 0) + days);
    }
    const utilizationPercent = totalUnits > 0 ? Math.round((bookedUnitDays / (totalUnits * rangeDays)) * 1000) / 10 : 0;
    const utilizationByCategory = Array.from(categoryFleet.entries())
      .map(([category, units]) => {
        const bookedDays = categoryBookedDays.get(category) || 0;
        return {
          category,
          units,
          utilizationPercent: units > 0 ? Math.round((bookedDays / (units * rangeDays)) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.utilizationPercent - a.utilizationPercent);

    const avgRentalDurationDays = revenueBookings.length
      ? Math.round(
          (revenueBookings.reduce((sum, b) => sum + (new Date(b.returnAt) - new Date(b.pickupAt)), 0) /
            revenueBookings.length /
            DAY_MS) *
            10,
        ) / 10
      : 0;

    // Pickup-volume heatmap: day-of-week (0=Sun) x 4-hour slot, real pickup
    // counts within the window (not a synthetic capacity %).
    const heatmap = Array.from({ length: 7 }, () => Array(6).fill(0));
    for (const b of overlappingBookings) {
      const d = new Date(b.pickupAt);
      if (d < from || d >= to) continue;
      const dow = d.getDay();
      const slot = Math.min(5, Math.floor(d.getHours() / 4));
      heatmap[dow][slot] += 1;
    }

    const idleUnits = fleetVehicles
      .map((v) => {
        const listing = v.shops.find((s) => s.shopId.toString() === shopId.toString());
        const qty = listing?.quantity || 1;
        const vehicleBookings = overlappingBookings.filter((b) => b.vehicleId.toString() === v._id.toString());
        const bookedDays = vehicleBookings.reduce(
          (sum, b) => sum + overlapDays(new Date(b.pickupAt), new Date(b.returnAt), from, to),
          0,
        );
        const capacityDays = qty * rangeDays;
        const idleDays = Math.max(0, capacityDays - bookedDays);
        const idlePercent = capacityDays > 0 ? Math.round((idleDays / capacityDays) * 1000) / 10 : 0;
        const earnings = vehicleBookings.reduce(
          (sum, b) => sum + (b.pricing?.estimatedAmount || 0) + (b.return?.extraPaymentTotal || 0),
          0,
        );
        return {
          vehicleId: v._id,
          name: v.name,
          category: v.category,
          quantity: qty,
          dailyRate: listing?.dailyRate || 0,
          idleDays: Math.round(idleDays * 10) / 10,
          idlePercent,
          earnings,
        };
      })
      .filter((u) => u.idlePercent >= 30)
      .sort((a, b) => b.idlePercent - a.idlePercent)
      .slice(0, 20);

    // ---------------- Customers ----------------
    const activeRiders = new Set(
      periodBookings.filter((b) => b.status !== "hold" && b.status !== "expired").map((b) => b.userId.toString()),
    ).size;

    const perUserAllTime = new Map();
    for (const b of allTimeBookings) {
      const uid = b.userId.toString();
      const row = perUserAllTime.get(uid) || {
        userId: uid,
        trips: 0,
        spend: 0,
        firstBookingAt: b.pickupAt,
      };
      if (b.status === "completed") row.trips += 1;
      row.spend += (b.pricing?.estimatedAmount || 0) + (b.return?.extraPaymentTotal || 0);
      if (new Date(b.pickupAt) < new Date(row.firstBookingAt)) row.firstBookingAt = b.pickupAt;
      perUserAllTime.set(uid, row);
    }
    const allRiders = Array.from(perUserAllTime.values());
    const repeatRiders = allRiders.filter((r) => r.trips >= 2).length;
    const totalRidersAllTime = allRiders.length;
    const avgLifetimeValue = totalRidersAllTime
      ? Math.round(allRiders.reduce((s, r) => s + r.spend, 0) / totalRidersAllTime)
      : 0;
    const newRidersInRange = allRiders.filter(
      (r) => new Date(r.firstBookingAt) >= from && new Date(r.firstBookingAt) < to,
    ).length;

    const cancelledInRange = periodBookings.filter((b) => b.status === "cancelled").length;
    const expiredInRange = periodBookings.filter((b) => b.status === "expired").length;
    const cancellationRatePercent =
      cancelledInRange + bookingsCount ? Math.round((cancelledInRange / (cancelledInRange + bookingsCount)) * 1000) / 10 : 0;

    res.json({
      range: { from, to, days: Math.round(rangeDays * 10) / 10 },
      revenue: {
        grossRevenue,
        rentalRevenue,
        ancillaryRevenue,
        bookingsCount,
        avgBookingValue,
        revPAB,
        revenueTrendPercent,
        prevGrossRevenue,
        trend: revenueTrend,
        byCategory: revenueByCategory,
        ancillaryBreakdown,
        deposits: { collected: depositsCollected, refunded: depositsRefunded, held: depositsHeld },
      },
      fleet: {
        totalUnits,
        utilizationPercent,
        bookedUnitDays: Math.round(bookedUnitDays * 10) / 10,
        avgRentalDurationDays,
        utilizationByCategory,
        heatmap,
        idleUnits,
      },
      customers: {
        activeRiders,
        repeatRiders,
        totalRidersAllTime,
        newRidersInRange,
        avgLifetimeValue,
        cancelledInRange,
        expiredInRange,
        cancellationRatePercent,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Paginated customer directory for the Analytics page's rider table — every
// row is a real rider grouped from this shop's own bookings.
async function getShopCustomerDirectory(req, res, next) {
  try {
    const resolved = await resolveShopScope(req);
    if (resolved.error) return res.status(422).json(resolved.error);
    const shopId = resolved.shopId;

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

    const grouped = await Booking.aggregate([
      { $match: { shopId: new mongoose.Types.ObjectId(shopId), status: { $in: REVENUE_STATUSES } } },
      { $sort: { pickupAt: -1 } },
      {
        $group: {
          _id: "$userId",
          name: { $first: "$userSnapshot.name" },
          phone: { $first: "$userSnapshot.phone" },
          lastVehicle: { $first: "$vehicleSnapshot.name" },
          trips: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
          lifetimeSpend: {
            $sum: { $add: [{ $ifNull: ["$pricing.estimatedAmount", 0] }, { $ifNull: ["$return.extraPaymentTotal", 0] }] },
          },
          lastBookingAt: { $max: "$pickupAt" },
        },
      },
      { $sort: { lifetimeSpend: -1 } },
    ]);

    const total = grouped.length;
    const start = (page - 1) * limit;
    const items = grouped.slice(start, start + limit).map((r) => ({
      userId: r._id,
      name: r.name || null,
      phone: r.phone || null,
      lastVehicle: r.lastVehicle || null,
      trips: r.trips,
      lifetimeSpend: r.lifetimeSpend,
      lastBookingAt: r.lastBookingAt,
      segment: r.trips >= 2 ? "Repeat" : "First-time",
    }));

    res.json({ items, total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getShopAnalytics, getShopCustomerDirectory };
