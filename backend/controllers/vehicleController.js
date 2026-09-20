const mongoose = require("mongoose");
const Vehicle = require("../models/Vehicle");
const Location = require("../models/Location");
const User = require("../models/User");
const catalog = require("../data/indianVehicles.json");

function findCatalogModel(brandKey, modelName) {
  const brand = catalog[brandKey];
  if (!brand) return null;
  const model = brand.models.find((m) => m.name === modelName);
  if (!model) return null;
  return { brand, model };
}

async function resolveShopIdForRequest(req, bodyShopId) {
  if (req.auth.role === "admin") {
    if (!bodyShopId || !mongoose.Types.ObjectId.isValid(bodyShopId)) {
      return { error: { code: "INVALID_SHOP", message: "Provide a valid shopId" } };
    }
    const shop = await Location.findById(bodyShopId);
    if (!shop) return { error: { code: "SHOP_NOT_FOUND", message: "That shop hub doesn't exist" } };
    return { shopId: shop._id };
  }

  // shop_owner: always use their own assigned shop, never a client-supplied one.
  const user = await User.findById(req.auth.sub);
  if (!user || !user.shopId) {
    return { error: { code: "NO_SHOP_ASSIGNED", message: "Your account isn't assigned to a shop hub" } };
  }
  return { shopId: user.shopId };
}

async function createVehicle(req, res, next) {
  try {
    const { brandKey, modelName, year } = req.body;
    if (!brandKey || !modelName) {
      return res.status(422).json({ code: "INVALID_MODEL", message: "brandKey and modelName are required" });
    }
    const found = findCatalogModel(brandKey, modelName);
    if (!found) {
      return res.status(422).json({ code: "UNKNOWN_MODEL", message: "That brand/model isn't in the vehicle catalogue" });
    }
    const yearNum = Number(year) || found.model.launchYear;

    const vehicle = await Vehicle.create({
      brandKey,
      modelName,
      name: `${brandKey} ${modelName}`,
      brand: found.brand.fullName,
      category: found.model.category,
      spec: found.model.spec,
      specSub: found.model.specSub,
      transmission: found.model.transmission,
      transmissionSub: found.model.transmissionSub,
      year: yearNum,
      badge: found.model.badge,
    });

    res.status(201).json(vehicle);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: "VEHICLE_EXISTS", message: "This model + year is already in the master catalogue" });
    }
    next(err);
  }
}

// Powers the catalogue page's stat pills and category filter chip counts.
// Always computed unfiltered so the numbers stay accurate regardless of the
// current page/filter/search the admin is looking at.
async function getVehicleStats(req, res, next) {
  try {
    const [result] = await Vehicle.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                approvedModels: { $sum: 1 },
                hubAdoptionShops: { $sum: { $size: "$shops" } },
                evCount: { $sum: { $cond: [{ $eq: ["$category", "E-Bike"] }, 1, 0] } },
              },
            },
          ],
          byCategory: [{ $group: { _id: "$category", count: { $sum: 1 } } }],
        },
      },
    ]);

    const totals = result.totals[0] || { approvedModels: 0, hubAdoptionShops: 0, evCount: 0 };
    const categoryCounts = {};
    for (const row of result.byCategory) categoryCounts[row._id] = row.count;

    const evFleetSharePercent = totals.approvedModels
      ? Math.round((totals.evCount / totals.approvedModels) * 1000) / 10
      : 0;

    res.json({
      approvedModels: totals.approvedModels,
      hubAdoptionShops: totals.hubAdoptionShops,
      evFleetSharePercent,
      categoryCounts,
    });
  } catch (err) {
    next(err);
  }
}

async function getVehicles(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const { category, brandKey, search } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (brandKey) filter.brandKey = brandKey;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { spec: { $regex: search, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      Vehicle.find(filter)
        .populate("shops.shopId", "shopName city state")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Vehicle.countDocuments(filter),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    next(err);
  }
}

// A shop owner's own fleet — vehicles they've listed at their shop, with
// their own charges (dailyRate, quantity, etc.) flattened onto each row.
// Admin can inspect any shop's fleet via ?shopId=.
async function getMyFleet(req, res, next) {
  try {
    const resolved = await resolveShopIdForRequest(req, req.query.shopId);
    if (resolved.error) return res.status(422).json(resolved.error);
    const shopId = resolved.shopId.toString();

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const { brandKey, year, search } = req.query;

    const filter = { "shops.shopId": resolved.shopId };
    if (brandKey) filter.brandKey = brandKey;
    if (year) filter.year = Number(year);
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
      ];
    }

    const [docs, total] = await Promise.all([
      Vehicle.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Vehicle.countDocuments(filter),
    ]);

    const items = docs.map((v) => {
      const listing = v.shops.find((s) => s.shopId.toString() === shopId);
      return {
        _id: v._id,
        brandKey: v.brandKey,
        modelName: v.modelName,
        name: v.name,
        brand: v.brand,
        category: v.category,
        spec: v.spec,
        specSub: v.specSub,
        transmission: v.transmission,
        transmissionSub: v.transmissionSub,
        year: v.year,
        badge: v.badge,
        images: v.images,
        quantity: listing?.quantity ?? 0,
        dailyRate: listing?.dailyRate ?? 0,
        weeklyDiscount: listing?.weeklyDiscount ?? 0,
        deposit: listing?.deposit ?? 0,
        minDurationHours: listing?.minDurationHours ?? 4,
        addedAt: listing?.addedAt ?? v.createdAt,
      };
    });

    res.json({ items, total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    next(err);
  }
}

// Powers the Fleet page's summary bar and the brand/year filter dropdowns —
// brands/years are always computed unfiltered so the dropdowns stay complete
// regardless of the current page/filter/search.
async function getMyFleetStats(req, res, next) {
  try {
    const resolved = await resolveShopIdForRequest(req, req.query.shopId);
    if (resolved.error) return res.status(422).json(resolved.error);

    const [result] = await Vehicle.aggregate([
      { $match: { "shops.shopId": resolved.shopId } },
      {
        $addFields: {
          myListing: {
            $first: { $filter: { input: "$shops", as: "s", cond: { $eq: ["$$s.shopId", resolved.shopId] } } },
          },
        },
      },
      {
        $facet: {
          totals: [{ $group: { _id: null, totalModels: { $sum: 1 }, totalUnits: { $sum: "$myListing.quantity" } } }],
          brands: [{ $group: { _id: "$brandKey" } }, { $sort: { _id: 1 } }],
          years: [{ $group: { _id: "$year" } }, { $sort: { _id: -1 } }],
        },
      },
    ]);

    const totals = result.totals[0] || { totalModels: 0, totalUnits: 0 };
    res.json({
      totalModels: totals.totalModels,
      totalUnits: totals.totalUnits,
      brands: result.brands.map((b) => b._id),
      years: result.years.map((y) => y._id),
    });
  } catch (err) {
    next(err);
  }
}

async function getVehicleById(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate("shops.shopId", "shopName city state");
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
}

async function updateVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });

    const brandKey = req.body.brandKey || vehicle.brandKey;
    const modelName = req.body.modelName || vehicle.modelName;
    const year = req.body.year !== undefined ? Number(req.body.year) : vehicle.year;

    const found = findCatalogModel(brandKey, modelName);
    if (!found) {
      return res.status(422).json({ code: "UNKNOWN_MODEL", message: "That brand/model isn't in the vehicle catalogue" });
    }

    vehicle.brandKey = brandKey;
    vehicle.modelName = modelName;
    vehicle.name = `${brandKey} ${modelName}`;
    vehicle.brand = found.brand.fullName;
    vehicle.category = found.model.category;
    vehicle.spec = found.model.spec;
    vehicle.specSub = found.model.specSub;
    vehicle.transmission = found.model.transmission;
    vehicle.transmissionSub = found.model.transmissionSub;
    vehicle.year = year;
    vehicle.badge = found.model.badge;

    await vehicle.save();
    res.json(vehicle);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: "VEHICLE_EXISTS", message: "This model + year is already in the master catalogue" });
    }
    next(err);
  }
}

async function deleteVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });
    await Vehicle.findByIdAndDelete(req.params.id);
    res.json({ message: "Vehicle removed from master catalogue" });
  } catch (err) {
    next(err);
  }
}

// Called later by a shop owner (or admin, on a shop's behalf) to list this
// master vehicle — with their own rental charges — in their shop's inventory.
// Upserts by shopId, so re-posting the same shop updates its existing listing.
async function addShopListing(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });

    const quantity = req.body.quantity !== undefined ? Number(req.body.quantity) : 1;
    if (!Number.isFinite(quantity) || quantity < 0) {
      return res.status(422).json({ code: "INVALID_QUANTITY", message: "quantity must be a non-negative number" });
    }

    const dailyRate = Number(req.body.dailyRate);
    if (!Number.isFinite(dailyRate) || dailyRate <= 0) {
      return res.status(422).json({ code: "INVALID_RATE", message: "dailyRate must be a positive number" });
    }

    const weeklyDiscount = req.body.weeklyDiscount !== undefined ? Number(req.body.weeklyDiscount) : 0;
    if (!Number.isFinite(weeklyDiscount) || weeklyDiscount < 0 || weeklyDiscount > 100) {
      return res.status(422).json({ code: "INVALID_DISCOUNT", message: "weeklyDiscount must be between 0 and 100" });
    }

    const deposit = req.body.deposit !== undefined ? Number(req.body.deposit) : 0;
    if (!Number.isFinite(deposit) || deposit < 0) {
      return res.status(422).json({ code: "INVALID_DEPOSIT", message: "deposit must be a non-negative number" });
    }

    const minDurationHours = req.body.minDurationHours !== undefined ? Number(req.body.minDurationHours) : 4;
    if (!Number.isFinite(minDurationHours) || minDurationHours < 1) {
      return res.status(422).json({ code: "INVALID_DURATION", message: "minDurationHours must be at least 1" });
    }

    const resolved = await resolveShopIdForRequest(req, req.body.shopId);
    if (resolved.error) return res.status(422).json(resolved.error);

    const existing = vehicle.shops.find((s) => s.shopId.toString() === resolved.shopId.toString());
    if (existing) {
      existing.quantity = quantity;
      existing.dailyRate = dailyRate;
      existing.weeklyDiscount = weeklyDiscount;
      existing.deposit = deposit;
      existing.minDurationHours = minDurationHours;
      existing.addedAt = new Date();
    } else {
      vehicle.shops.push({
        shopId: resolved.shopId,
        quantity,
        dailyRate,
        weeklyDiscount,
        deposit,
        minDurationHours,
        addedAt: new Date(),
      });
    }

    await vehicle.save();
    const populated = await vehicle.populate("shops.shopId", "shopName city state");
    res.json(populated);
  } catch (err) {
    next(err);
  }
}

async function removeShopListing(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });

    let targetShopId = req.params.shopId;
    if (req.auth.role !== "admin") {
      const resolved = await resolveShopIdForRequest(req, null);
      if (resolved.error) return res.status(422).json(resolved.error);
      targetShopId = resolved.shopId.toString();
    }

    vehicle.shops = vehicle.shops.filter((s) => s.shopId.toString() !== targetShopId);
    await vehicle.save();
    const populated = await vehicle.populate("shops.shopId", "shopName city state");
    res.json(populated);
  } catch (err) {
    next(err);
  }
}

// Reserved 4-slot image array — filled in later once photo upload exists.
async function setImages(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ code: "NOT_FOUND", message: "Vehicle not found" });

    const { images } = req.body;
    if (!Array.isArray(images) || images.length > 4) {
      return res.status(422).json({ code: "INVALID_IMAGES", message: "images must be an array of at most 4 URLs" });
    }

    const padded = [...images, null, null, null, null].slice(0, 4);
    vehicle.images = padded;
    await vehicle.save();
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createVehicle,
  getVehicleStats,
  getMyFleet,
  getMyFleetStats,
  getVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
  addShopListing,
  removeShopListing,
  setImages,
};
