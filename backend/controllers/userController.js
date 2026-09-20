const User = require("../models/User");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

module.exports = { getUsers, createUser, getMe, completeProfile };
