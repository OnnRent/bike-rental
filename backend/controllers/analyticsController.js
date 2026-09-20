const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const User = require("../models/User");

const DAY_MS = 24 * 60 * 60 * 1000;
// Bookings that actually reached a real commercial outcome (paid/renting/settled) —
// hold (never confirmed) and expired (abandoned hold) never generated revenue.
const REVENUE_STATUSES = ["confirmed", "active", "completed"];
const HEATMAP_SLOT_HOURS = 4; // 6 slots of 4h = 24h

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

// A walk-in (createWalkInBooking) is created already-confirmed with an
// explicit walkIn flag on its first event; a rider-initiated booking always
// starts as a "BookingHeld" event with no such flag. This is the only real
// "channel" signal this data model carries — there's no acquisition-channel
// tracking beyond it.
function isWalkIn(booking) {
  return booking.events?.[0]?.meta?.walkIn === true;
}

// True occupancy heatmap: for every day in the window, sample each 4-hour
// slot's midpoint and count how many bookings actually cover that instant,
// then average across however many times that weekday occurred. This is a
// real utilization % per day-of-week × time-slot cell, not a proxy count.
function buildOccupancyHeatmap(bookings, from, to, totalUnits) {
  const slots = 24 / HEATMAP_SLOT_HOURS;
  const sums = Array.from({ length: 7 }, () => Array(slots).fill(0));
  const samples = Array.from({ length: 7 }, () => Array(slots).fill(0));
  const parsed = bookings.map((b) => ({ start: new Date(b.pickupAt).getTime(), end: new Date(b.returnAt).getTime() }));

  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  while (cursor < to) {
    const dow = cursor.getDay();
    for (let slot = 0; slot < slots; slot++) {
      const sampleTime = new Date(cursor);
      sampleTime.setHours(slot * HEATMAP_SLOT_HOURS + HEATMAP_SLOT_HOURS / 2, 0, 0, 0);
      const t = sampleTime.getTime();
      let occupied = 0;
      for (const b of parsed) {
        if (b.start <= t && b.end > t) occupied++;
      }
      sums[dow][slot] += totalUnits > 0 ? Math.min(100, (occupied / totalUnits) * 100) : 0;
      samples[dow][slot] += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return sums.map((row, d) => row.map((sum, s) => (samples[d][s] ? Math.round(sum / samples[d][s]) : 0)));
}

// Buckets bookings by duration — the only real "trip type" signal available
// (there's no separate hourly/daily/weekly plan concept in the pricing model).
function buildDurationMix(bookings) {
  const buckets = [
    { key: "hourly", label: "Hourly (<24h)", min: 0, max: 1, count: 0, totalDays: 0 },
    { key: "daily", label: "1-6 Days", min: 1, max: 7, count: 0, totalDays: 0 },
    { key: "weekly", label: "Weekly+ (7d+)", min: 7, max: Infinity, count: 0, totalDays: 0 },
  ];
  for (const b of bookings) {
    const days = (new Date(b.returnAt) - new Date(b.pickupAt)) / DAY_MS;
    const bucket = buckets.find((x) => days >= x.min && days < x.max) || buckets[buckets.length - 1];
    bucket.count += 1;
    bucket.totalDays += days;
  }
  const total = bookings.length || 1;
  return buckets.map((b) => ({
    key: b.key,
    label: b.label,
    count: b.count,
    percent: Math.round((b.count / total) * 1000) / 10,
    avgDays: b.count ? Math.round((b.totalDays / b.count) * 10) / 10 : 0,
  }));
}

// Revenue trend granularity adapts to the window: short windows show daily
// bars, longer windows roll up into weekly buckets so the chart stays
// readable instead of showing 90 razor-thin bars.
function buildRevenueTrend(revenueBookings, ancillaryBookings, from, to, rangeDays) {
  if (rangeDays <= 14) {
    const map = new Map();
    for (const b of revenueBookings) {
      const key = new Date(b.pickupAt).toISOString().slice(0, 10);
      map.set(key, (map.get(key) || 0) + (b.pricing?.estimatedAmount || 0));
    }
    for (const b of ancillaryBookings) {
      const key = new Date(b.pickupAt).toISOString().slice(0, 10);
      map.set(key, (map.get(key) || 0) + (b.return?.extraPaymentTotal || 0));
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ label: date, amount: Math.round(amount) }));
  }

  const weeks = [];
  let cursor = new Date(from);
  let idx = 1;
  while (cursor < to) {
    const start = new Date(cursor);
    const end = new Date(Math.min(cursor.getTime() + 7 * DAY_MS, to.getTime()));
    weeks.push({ idx, start, end, amount: 0 });
    cursor = end;
    idx += 1;
  }
  const fmt = (d) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  const addToWeek = (date, amount) => {
    const t = new Date(date).getTime();
    const w = weeks.find((w) => t >= w.start.getTime() && t < w.end.getTime());
    if (w) w.amount += amount;
  };
  for (const b of revenueBookings) addToWeek(b.pickupAt, b.pricing?.estimatedAmount || 0);
  for (const b of ancillaryBookings) addToWeek(b.pickupAt, b.return?.extraPaymentTotal || 0);
  return weeks.map((w) => ({
    label: `W${w.idx} (${fmt(w.start)} - ${fmt(new Date(w.end.getTime() - 1))})`,
    amount: Math.round(w.amount),
  }));
}

// Powers the shop owner's Analytics page — revenue, fleet utilization and
// customer intelligence, all derived from this shop's own bookings/fleet.
// Every number here comes from real documents. Metrics that would require
// data this app never records — operating costs/margin, rejected-search
// ("unmet demand") logs, payout/disbursal tracking, cross-shop transfers —
// are intentionally left out rather than invented.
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
    // used for utilization/idle/heatmap math, independent of when picked up.
    const overlappingBookings = await Booking.find({
      shopId,
      status: { $in: REVENUE_STATUSES },
      pickupAt: { $lt: to },
      returnAt: { $gt: from },
    }).lean();

    // ---------------- Fleet composition (needed by both tabs) ----------------
    const totalUnits = fleetVehicles.reduce((sum, v) => {
      const listing = v.shops.find((s) => s.shopId.toString() === shopId.toString());
      return sum + (listing?.quantity || 0);
    }, 0);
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
        const pct = units > 0 ? Math.round((bookedDays / (units * rangeDays)) * 1000) / 10 : 0;
        return {
          category,
          units,
          utilizationPercent: pct,
          status: pct >= 75 ? "buy_more" : "optimal",
        };
      })
      .sort((a, b) => b.utilizationPercent - a.utilizationPercent);
    const categoryUtilLookup = new Map(utilizationByCategory.map((c) => [c.category, c.utilizationPercent]));

    // Per-vehicle stats, shared between the Fleet audit table and the
    // Revenue-by-vehicle breakdown so it's computed once.
    const perVehicleStats = fleetVehicles.map((v) => {
      const listing = v.shops.find((s) => s.shopId.toString() === shopId.toString());
      const qty = listing?.quantity || 1;
      const vehicleBookings = overlappingBookings.filter((b) => b.vehicleId.toString() === v._id.toString());
      const bookedDaysV = vehicleBookings.reduce(
        (sum, b) => sum + overlapDays(new Date(b.pickupAt), new Date(b.returnAt), from, to),
        0,
      );
      const capacityDays = qty * rangeDays;
      const idleDays = Math.max(0, capacityDays - bookedDaysV);
      const idlePercent = capacityDays > 0 ? Math.round((idleDays / capacityDays) * 1000) / 10 : 0;
      const revenue = vehicleBookings.reduce(
        (sum, b) => sum + (b.pricing?.estimatedAmount || 0) + (b.return?.extraPaymentTotal || 0),
        0,
      );
      const classification = idlePercent >= 30 ? "high_idle" : idlePercent <= 15 ? "near_capacity" : "healthy";
      return {
        vehicleId: v._id,
        name: v.name,
        category: v.category,
        quantity: qty,
        dailyRate: listing?.dailyRate || 0,
        bookingsCount: vehicleBookings.length,
        revenue,
        idleDays: Math.round(idleDays * 10) / 10,
        idlePercent,
        classification,
      };
    });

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

    const revPAB = totalUnits > 0 ? Math.round(grossRevenue / (totalUnits * rangeDays)) : 0;
    const avgRentalDurationDays = revenueBookings.length
      ? Math.round(
          (revenueBookings.reduce((sum, b) => sum + (new Date(b.returnAt) - new Date(b.pickupAt)), 0) /
            revenueBookings.length /
            DAY_MS) *
            10,
        ) / 10
      : 0;
    const avgDailyRateRealized = avgRentalDurationDays ? Math.round(avgBookingValue / avgRentalDurationDays) : 0;

    const revenueTrend = buildRevenueTrend(revenueBookings, ancillaryBookings, from, to, rangeDays);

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
    const revenueByCategory = Array.from(categoryMap.values())
      .map((r) => ({ ...r, utilizationPercent: categoryUtilLookup.get(r.category) ?? 0 }))
      .sort((a, b) => b.revenue - a.revenue);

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
    const ancillaryBreakdown = Array.from(chargeMap.values())
      .map((c) => ({ ...c, percentOfAncillary: ancillaryRevenue ? Math.round((c.amount / ancillaryRevenue) * 1000) / 10 : 0 }))
      .sort((a, b) => b.amount - a.amount);

    const channelMap = { online: { count: 0, revenue: 0 }, walkIn: { count: 0, revenue: 0 } };
    for (const b of revenueBookings) {
      const key = isWalkIn(b) ? "walkIn" : "online";
      channelMap[key].count += 1;
      channelMap[key].revenue += b.pricing?.estimatedAmount || 0;
    }
    for (const b of ancillaryBookings) {
      const key = isWalkIn(b) ? "walkIn" : "online";
      channelMap[key].revenue += b.return?.extraPaymentTotal || 0;
    }
    const channelTotalCount = channelMap.online.count + channelMap.walkIn.count || 1;
    const bookingsByChannel = {
      online: { ...channelMap.online, percent: Math.round((channelMap.online.count / channelTotalCount) * 1000) / 10 },
      walkIn: { ...channelMap.walkIn, percent: Math.round((channelMap.walkIn.count / channelTotalCount) * 1000) / 10 },
    };

    const depositsCollected = revenueBookings.reduce((sum, b) => sum + (b.pricing?.deposit || 0), 0);
    const depositsRefunded = ancillaryBookings.reduce((sum, b) => sum + Math.max(0, b.return?.netSettlement || 0), 0);
    const depositsDeducted = ancillaryBookings.reduce(
      (sum, b) => sum + Math.min(b.pricing?.deposit || 0, b.return?.extraPaymentTotal || 0),
      0,
    );
    const depositsHeld = activeDepositAgg[0]?.total || 0;

    const revenueByVehicle = [...perVehicleStats].filter((v) => v.revenue > 0).sort((a, b) => b.revenue - a.revenue);

    // ---------------- Fleet utilization ----------------
    const occupancyHeatmap = buildOccupancyHeatmap(overlappingBookings, from, to, totalUnits);
    const durationMix = buildDurationMix(revenueBookings);

    const idleUnits = [...perVehicleStats].sort((a, b) => b.idlePercent - a.idlePercent);
    const idleSummary = {
      highIdleCount: idleUnits.filter((u) => u.classification === "high_idle").length,
      nearCapacityCount: idleUnits.filter((u) => u.classification === "near_capacity").length,
      healthyCount: idleUnits.filter((u) => u.classification === "healthy").length,
      cumulativeIdleDaysHigh: Math.round(
        idleUnits.filter((u) => u.classification === "high_idle").reduce((sum, u) => sum + u.idleDays, 0) * 10,
      ) / 10,
    };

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
        avgDailyRateRealized,
        avgRentalDurationDays,
        revPAB,
        revenueTrendPercent,
        prevGrossRevenue,
        trend: revenueTrend,
        byCategory: revenueByCategory,
        byVehicle: revenueByVehicle,
        ancillaryBreakdown,
        bookingsByChannel,
        deposits: { collected: depositsCollected, refunded: depositsRefunded, deducted: depositsDeducted, held: depositsHeld },
      },
      fleet: {
        totalUnits,
        utilizationPercent,
        bookedUnitDays: Math.round(bookedUnitDays * 10) / 10,
        capacityUnitDays: Math.round(totalUnits * rangeDays * 10) / 10,
        avgRentalDurationDays,
        durationMix,
        utilizationByCategory,
        heatmap: occupancyHeatmap,
        heatmapSlotHours: HEATMAP_SLOT_HOURS,
        idleUnits,
        idleSummary,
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
