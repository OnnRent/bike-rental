const User = require("../models/User");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.auth.sub).populate("shopId", "shopName city state");
    if (!user) {
      return res.status(404).json({ code: "NOT_FOUND", message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function completeProfile(req, res, next) {
  try {
    const { name, email, dlNumber, dlVerified } = req.body;

    if (email !== undefined && !EMAIL_REGEX.test(email)) {
      return res.status(422).json({ code: "INVALID_EMAIL", message: "Enter a valid email address" });
    }

    const update = {};
    if (name !== undefined) update.name = name;
    if (email !== undefined) update.email = email;
    // Rider-submitted DL number is cross-checked physically at pickup, so it
    // doesn't imply dlVerified — that flag is set separately once verified.
    if (dlNumber !== undefined) update.dlNumber = dlNumber;
    if (dlVerified !== undefined) update.dlVerified = dlVerified;

    const user = await User.findByIdAndUpdate(req.auth.sub, update, { new: true });
    if (!user) {
      return res.status(404).json({ code: "NOT_FOUND", message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: "EMAIL_TAKEN", message: "Email already in use" });
    }
    next(err);
  }
}

async function getUsers(req, res, next) {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await User.create(req.body);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

// Shop-side walk-in identification: look the rider up by phone, and only
// create a new account if none exists yet — never overwrites an existing
// user's name. Used by the "Customer / Rider Identification" step so the
// shop owner doesn't need to know in advance whether this rider has an
// account.
async function findOrCreateWalkInUser(req, res, next) {
  try {
    const { phone, name } = req.body;
    if (!PHONE_REGEX.test(phone || "")) {
      return res.status(422).json({ code: "INVALID_PHONE", message: "Enter a valid 10-digit mobile number" });
    }
    if (!name || !name.trim()) {
      return res.status(422).json({ code: "INVALID_NAME", message: "Enter the rider's name" });
    }

    let user = await User.findOne({ phone });
    if (!user) {
      user = await User.create({ phone, name: name.trim() });
    }

    res.json(user);
  } catch (err) {
    next(err);
  }
}

module.exports = { getUsers, createUser, getMe, completeProfile, findOrCreateWalkInUser };
