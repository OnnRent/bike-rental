const express = require("express");
const requireAuth = require("../middleware/auth");
const { getShopAnalytics, getShopCustomerDirectory } = require("../controllers/analyticsController");

const router = express.Router();

router.get("/shop", requireAuth(["admin", "shop_owner"]), getShopAnalytics);
router.get("/shop/customers", requireAuth(["admin", "shop_owner"]), getShopCustomerDirectory);

module.exports = router;
