const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  getFleetAvailability,
  createBooking,
  createWalkInBooking,
  createRazorpayOrder,
  confirmBooking,
  completePickup,
  completeReturn,
  cancelBooking,
  getBookings,
  getBookingById,
  downloadBookingInvoice,
  downloadBookingInvoicePublic,
  getBookingStats,
} = require("../controllers/bookingController");

const router = express.Router();

// Fixed segments (/stats, /availability, /walkin) must be registered before
// /:id or Express would treat them as an id param.
router.get("/stats", requireAuth(["admin", "shop_owner"]), getBookingStats);
router.get("/availability", requireAuth(["admin", "shop_owner"]), getFleetAvailability);
router.post("/walkin", requireAuth(["admin", "shop_owner"]), createWalkInBooking);

router.post("/", requireAuth(["user"]), createBooking);
router.get("/", requireAuth(["admin", "shop_owner", "user"]), getBookings);
router.get("/:id", requireAuth(["admin", "shop_owner", "user"]), getBookingById);
router.get("/:id/invoice", requireAuth(["admin", "shop_owner", "user"]), downloadBookingInvoice);
// No requireAuth — this is what WhatsApp/MSG91's servers fetch the invoice
// from; it's gated by its own signed token instead (see downloadBookingInvoicePublic).
router.get("/:id/invoice/public", downloadBookingInvoicePublic);

router.post("/:id/razorpay-order", requireAuth(["user"]), createRazorpayOrder);
router.post("/:id/confirm", requireAuth(["admin", "user"]), confirmBooking);
router.patch("/:id/pickup", requireAuth(["admin", "shop_owner"]), completePickup);
router.patch("/:id/return", requireAuth(["admin", "shop_owner"]), completeReturn);
router.post("/:id/cancel", requireAuth(["admin", "shop_owner", "user"]), cancelBooking);

module.exports = router;
