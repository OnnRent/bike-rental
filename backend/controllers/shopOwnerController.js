const mongoose = require("mongoose");
const User = require("../models/User");
const Location = require("../models/Location");

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function validateShopId(shopId) {
  if (!mongoose.Types.ObjectId.isValid(shopId)) {
    return { code: "INVALID_SHOP", message: "Select a valid shop hub" };
  }
  const shop = await Location.findById(shopId);
  if (!shop) {
    return { code: "SHOP_NOT_FOUND", message: "That shop hub doesn't exist" };
  }
  return null;
}

async function createShopOwner(req, res, next) {
  try {
    const { fullName, phone, email, shopId } = req.body;

    if (!fullName?.trim()) {
      return res.status(422).json({ code: "INVALID_NAME", message: "Enter the owner's full name" });
    }
    if (!PHONE_REGEX.test(phone || "")) {
      return res.status(422).json({ code: "INVALID_PHONE", message: "Enter a valid 10-digit mobile number" });
    }
    if (email !== undefined && email !== "" && !EMAIL_REGEX.test(email)) {
      return res.status(422).json({ code: "INVALID_EMAIL", message: "Enter a valid email address" });
    }
    if (!shopId) {
      return res.status(422).json({ code: "INVALID_SHOP", message: "Select a shop hub" });
    }
    const shopError = await validateShopId(shopId);
    if (shopError) return res.status(422).json(shopError);

    const existing = await User.findOne({ phone });
    if (existing) {
      return res.status(409).json({ code: "PHONE_TAKEN", message: "A user with this phone number already exists" });
    }

    const owner = await User.create({
      name: fullName.trim(),
      phone,
      email: email?.trim() || undefined,
      role: "shop_owner",
      shopId,
    });

    const populated = await owner.populate("shopId", "shopName city state");
    res.status(201).json(populated);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: "EMAIL_TAKEN", message: "Email already in use" });
    }
    next(err);
  }
}

async function getShopOwners(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const { search } = req.query;
    const sortOrder = req.query.sort === "createdAt:asc" ? 1 : -1;

    const filter = { role: "shop_owner" };
    if (search) {
      filter.$or = [{ name: { $regex: search, $options: "i" } }, { phone: { $regex: search, $options: "i" } }];
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .select("-dlNumber -digilocker")
        .populate("shopId", "shopName city state")
        .sort({ createdAt: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      items,
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (err) {
    next(err);
  }
}

async function updateShopOwner(req, res, next) {
  try {
    const existing = await User.findById(req.params.id);
    if (!existing || existing.role !== "shop_owner") {
      return res.status(404).json({ code: "NOT_FOUND", message: "Shop owner not found" });
    }

    const { fullName, phone, email, shopId } = req.body;
    const update = {};

    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return res.status(422).json({ code: "INVALID_NAME", message: "Enter the owner's full name" });
      }
      update.name = fullName.trim();
    }

    if (phone !== undefined) {
      if (!PHONE_REGEX.test(phone)) {
        return res.status(422).json({ code: "INVALID_PHONE", message: "Enter a valid 10-digit mobile number" });
      }
      if (phone !== existing.phone) {
        const phoneTaken = await User.findOne({ phone, _id: { $ne: existing._id } });
        if (phoneTaken) {
          return res.status(409).json({ code: "PHONE_TAKEN", message: "A user with this phone number already exists" });
        }
      }
      update.phone = phone;
    }

    if (email !== undefined) {
      if (email !== "" && !EMAIL_REGEX.test(email)) {
        return res.status(422).json({ code: "INVALID_EMAIL", message: "Enter a valid email address" });
      }
      update.email = email || undefined;
    }

    if (shopId !== undefined) {
      const shopError = await validateShopId(shopId);
      if (shopError) return res.status(422).json(shopError);
      update.shopId = shopId;
    }

    const owner = await User.findByIdAndUpdate(req.params.id, update, { new: true })
      .select("-dlNumber -digilocker")
      .populate("shopId", "shopName city state");

    res.json(owner);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: "EMAIL_TAKEN", message: "Email already in use" });
    }
    next(err);
  }
}

async function deleteShopOwner(req, res, next) {
  try {
    const existing = await User.findById(req.params.id);
    if (!existing || existing.role !== "shop_owner") {
      return res.status(404).json({ code: "NOT_FOUND", message: "Shop owner not found" });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "Shop owner deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { createShopOwner, getShopOwners, updateShopOwner, deleteShopOwner };
