const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  createVehicle,
  getVehicleStats,
  getMyFleet,
  getMyFleetStats,
  getVehicles,
  searchVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
  addShopListing,
  removeShopListing,
  setImages,
} = require("../controllers/vehicleController");

const router = express.Router();

// Admin-only: manage the master catalogue itself.
router.post("/", requireAuth(["admin"]), createVehicle);
router.patch("/:id", requireAuth(["admin"]), updateVehicle);
router.delete("/:id", requireAuth(["admin"]), deleteVehicle);
router.patch("/:id/images", requireAuth(["admin"]), setImages);

// Admin (browse) + shop_owner (browse to pick a vehicle for their shop).
// Fixed segments (/stats, /mine, /mine/stats, /search) must be registered
// before /:id or Express would treat them as an id param.
router.get("/stats", requireAuth(["admin", "shop_owner"]), getVehicleStats);
router.get("/mine/stats", requireAuth(["admin", "shop_owner"]), getMyFleetStats);
router.get("/mine", requireAuth(["admin", "shop_owner"]), getMyFleet);
router.get("/search", requireAuth(["user", "admin"]), searchVehicles);
router.get("/", requireAuth(["admin", "shop_owner"]), getVehicles);
router.get("/:id", requireAuth(["admin", "shop_owner"]), getVehicleById);

// Admin (on behalf of any shop) + shop_owner (their own shop only).
router.post("/:id/shops", requireAuth(["admin", "shop_owner"]), addShopListing);
router.delete("/:id/shops/:shopId", requireAuth(["admin", "shop_owner"]), removeShopListing);

module.exports = router;
