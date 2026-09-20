const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  getFleetAvailability,
  createBooking,
  confirmBooking,
  completePickup,
  completeReturn,
  cancelBooking,
  getBookings,
  getBookingById,
  getBookingStats,
} = require("../controllers/bookingController");

const router = express.Router();

// Fixed segments (/stats, /availability) must be registered before /:id or
// Express would treat them as an id param.
router.get("/stats", requireAuth(["admin", "shop_owner"]), getBookingStats);
router.get("/availability", requireAuth(["admin", "shop_owner"]), getFleetAvailability);

router.post("/", requireAuth(["user"]), createBooking);
router.get("/", requireAuth(["admin", "shop_owner", "user"]), getBookings);
router.get("/:id", requireAuth(["admin", "shop_owner", "user"]), getBookingById);

router.post("/:id/confirm", requireAuth(["admin", "user"]), confirmBooking);
router.patch("/:id/pickup", requireAuth(["admin", "shop_owner"]), completePickup);
router.patch("/:id/return", requireAuth(["admin", "shop_owner"]), completeReturn);
router.post("/:id/cancel", requireAuth(["admin", "shop_owner", "user"]), cancelBooking);

module.exports = router;
