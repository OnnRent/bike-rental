const express = require("express");
const { requestOtp, verifyOtp } = require("../controllers/authController");

const router = express.Router();

router.post("/otp/request", requestOtp);
router.post("/otp/verify", verifyOtp);

module.exports = router;
