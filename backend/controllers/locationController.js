const Location = require("../models/Location");
const statesAndCities = require("../data/indianStatesCities.json");

const MAP_LINK_REGEX = /^https?:\/\/.+/i;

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

    res.json({
      items,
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
