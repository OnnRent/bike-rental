const User = require("../models/User");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Total active customers (role: "user") plus week-over-week signup trend.
async function getCustomerStats(req, res, next) {
  try {
    const now = Date.now();
    const startOfThisWeek = new Date(now - WEEK_MS);
    const startOfLastWeek = new Date(now - 2 * WEEK_MS);

    const [total, newThisWeek, newLastWeek] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", createdAt: { $gte: startOfThisWeek } }),
      User.countDocuments({ role: "user", createdAt: { $gte: startOfLastWeek, $lt: startOfThisWeek } }),
    ]);

    res.json({
      total,
      newThisWeek,
      newLastWeek,
      weeklyChange: newThisWeek - newLastWeek,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCustomerStats };
