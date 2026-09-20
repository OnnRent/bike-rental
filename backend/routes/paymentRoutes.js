const express = require("express");
const { handleRazorpayWebhook } = require("../controllers/paymentWebhookController");

const router = express.Router();

// Needs the raw request body (not the parsed JSON) to verify Razorpay's
// HMAC signature, so this router must be mounted before app.use(express.json()).
router.post("/razorpay/webhook", express.raw({ type: "application/json" }), handleRazorpayWebhook);

module.exports = router;
