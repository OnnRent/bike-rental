const express = require("express");
const { getCustomerStats } = require("../controllers/adminStatsController");
const requireAuth = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth(["admin"]));

router.get("/customers", getCustomerStats);

module.exports = router;
