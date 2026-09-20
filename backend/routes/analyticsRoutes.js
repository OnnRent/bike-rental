const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  getShopAnalytics,
  getShopCustomerDirectory,
  getPlatformAnalytics,
  getPlatformCustomerDirectory,
} = require("../controllers/analyticsController");

const router = express.Router();

router.get("/shop", requireAuth(["admin", "shop_owner"]), getShopAnalytics);
router.get("/shop/customers", requireAuth(["admin", "shop_owner"]), getShopCustomerDirectory);
router.get("/platform", requireAuth(["admin"]), getPlatformAnalytics);
router.get("/platform/customers", requireAuth(["admin"]), getPlatformCustomerDirectory);

module.exports = router;
