const Location = require("../models/Location");
const Vehicle = require("../models/Vehicle");
const Booking = require("../models/Booking");
const statesAndCities = require("../data/indianStatesCities.json");

const MAP_LINK_REGEX = /^https?:\/\/.+/i;
const DAY_MS = 24 * 60 * 60 * 1000;
const UTILIZATION_WINDOW_DAYS = 30;
const OCCUPYING_STATUSES = ["confirmed", "active", "completed"];

function overlapDays(aStart, aEnd, bStart, bEnd) {
  const start = Math.max(aStart.getTime(), bStart.getTime());
  const end = Math.min(aEnd.getTime(), bEnd.getTime());
  return Math.max(0, (end - start) / DAY_MS);
}

async function createLocation(req, res, next) {
  try {
    const { shopName, state, city, googleMapLink } = req.body;

    if (!shopName?.trim()) {
      return res.status(422).json({ code: "INVALID_SHOP_NAME", message: "Enter a shop name" });
    }
    if (!statesAndCities[state]) {
      return res.status(422).json({ code: "INVALID_STATE", message: "Select a valid state" });
    }
    if (!statesAndCities[state].includes(city)) {
      return res.status(422).json({ code: "INVALID_CITY", message: "Select a valid city for the chosen state" });
    }
    if (!MAP_LINK_REGEX.test(googleMapLink || "")) {
      return res.status(422).json({ code: "INVALID_MAP_LINK", message: "Enter a valid Google Maps link" });
    }

    const location = await Location.create({
      shopName: shopName.trim(),
      state,
      city,
      googleMapLink: googleMapLink.trim(),
      createdBy: req.auth.sub,
    });

    res.status(201).json(location);
  } catch (err) {
    next(err);
  }
}

async function updateLocation(req, res, next) {
  try {
    const existing = await Location.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ code: "NOT_FOUND", message: "Location not found" });
    }

    const { shopName, state, city, googleMapLink } = req.body;
    const update = {};

    if (shopName !== undefined) {
      if (!shopName.trim()) {
        return res.status(422).json({ code: "INVALID_SHOP_NAME", message: "Enter a shop name" });
      }
      update.shopName = shopName.trim();
    }

    if (state !== undefined || city !== undefined) {
      const nextState = state !== undefined ? state : existing.state;
      const nextCity = city !== undefined ? city : existing.city;

      if (!statesAndCities[nextState]) {
        return res.status(422).json({ code: "INVALID_STATE", message: "Select a valid state" });
      }
      if (!statesAndCities[nextState].includes(nextCity)) {
        return res.status(422).json({ code: "INVALID_CITY", message: "Select a valid city for the chosen state" });
      }
      update.state = nextState;
      update.city = nextCity;
    }

    if (googleMapLink !== undefined) {
      if (!MAP_LINK_REGEX.test(googleMapLink)) {
        return res.status(422).json({ code: "INVALID_MAP_LINK", message: "Enter a valid Google Maps link" });
      }
      update.googleMapLink = googleMapLink.trim();
    }

    const location = await Location.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(location);
  } catch (err) {
    next(err);
  }
}

const DEFAULT_PAGE_LIMIT = 10;
const MAX_PAGE_LIMIT = 100;

async function getLocations(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || DEFAULT_PAGE_LIMIT, 1), MAX_PAGE_LIMIT);
    const { city, search } = req.query;

    const filter = {};
    if (city && city !== "All Cities") filter.city = city;
    if (search) filter.shopName = { $regex: search, $options: "i" };

    const [items, total, cityCountsAgg] = await Promise.all([
      Location.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Location.countDocuments(filter),
      // City breakdown is always computed across ALL locations, unfiltered,
      // so the "Active Coverage Cities" stat stays accurate regardless of
      // whatever page/filter/search the list itself is currently showing.
      Location.aggregate([{ $group: { _id: "$city", count: { $sum: 1 } } }]),
    ]);

    const cityCounts = {};
    for (const { _id, count } of cityCountsAgg) cityCounts[_id] = count;

    // Live fleet size + trailing-30-day utilization, computed only for the
    // shops on this page (not the whole platform) — cheap enough to do on
    // every list request, and always reflects real bookings/listings.
    const shopIds = items.map((l) => l._id);
    const utilTo = new Date();
    const utilFrom = new Date(utilTo.getTime() - UTILIZATION_WINDOW_DAYS * DAY_MS);

    const [fleetVehicles, overlappingBookings] = await Promise.all([
      Vehicle.find({ "shops.shopId": { $in: shopIds } })
        .select("shops")
        .lean(),
      Booking.find({
        shopId: { $in: shopIds },
        status: { $in: OCCUPYING_STATUSES },
        pickupAt: { $lt: utilTo },
        returnAt: { $gt: utilFrom },
      })
        .select("shopId pickupAt returnAt")
        .lean(),
    ]);

    const fleetByShop = new Map();
    for (const v of fleetVehicles) {
      for (const s of v.shops) {
        const sid = s.shopId.toString();
        fleetByShop.set(sid, (fleetByShop.get(sid) || 0) + (s.quantity || 0));
      }
    }
    const bookedDaysByShop = new Map();
    for (const b of overlappingBookings) {
      const sid = b.shopId.toString();
      const days = overlapDays(new Date(b.pickupAt), new Date(b.returnAt), utilFrom, utilTo);
      bookedDaysByShop.set(sid, (bookedDaysByShop.get(sid) || 0) + days);
    }

    const itemsWithStats = items.map((loc) => {
      const sid = loc._id.toString();
      const liveFleetUnits = fleetByShop.get(sid) || 0;
      const bookedDays = bookedDaysByShop.get(sid) || 0;
      const utilizationPercent =
        liveFleetUnits > 0 ? Math.round((bookedDays / (liveFleetUnits * UTILIZATION_WINDOW_DAYS)) * 1000) / 10 : 0;
      return { ...loc.toObject(), liveFleetUnits, utilizationPercent };
    });

    res.json({
      items: itemsWithStats,
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
      cityCounts,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteLocation(req, res, next) {
  try {
    const location = await Location.findByIdAndDelete(req.params.id);
    if (!location) {
      return res.status(404).json({ code: "NOT_FOUND", message: "Location not found" });
    }
    res.json({ message: "Location deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { createLocation, getLocations, updateLocation, deleteLocation };
