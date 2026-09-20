const express = require("express");
const { requestOtp, verifyOtp, loginCheck, loginOnboard, loginWithPassword, resetPassword } = require("../controllers/authController");

const router = express.Router();

router.post("/otp/request", requestOtp);
router.post("/otp/verify", verifyOtp);

router.post("/login/check", loginCheck);
router.post("/login/onboard", loginOnboard);
router.post("/login/password", loginWithPassword);
router.post("/login/reset-password", resetPassword);

module.exports = router;
