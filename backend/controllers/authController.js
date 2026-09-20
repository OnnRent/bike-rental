const redis = require("../config/redis");
const User = require("../models/User");
const { signAccessToken, signRefreshToken } = require("../utils/jwt");
const { isMsg91Configured, sendOtpSms } = require("../services/msg91");
const {
  OTP_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_SENDS,
  OTP_SEND_WINDOW_SECONDS,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateOtp,
  hashOtp,
  matchesHash,
} = require("../utils/otp");

const PHONE_REGEX = /^[6-9]\d{9}$/;

function otpKey(phone) {
  return `otp:${phone}`;
}
function attemptsKey(phone) {
  return `otp:attempts:${phone}`;
}
function sendsKey(phone) {
  return `otp:sends:${phone}`;
}
function cooldownKey(phone) {
  return `otp:cooldown:${phone}`;
}

async function requestOtp(req, res, next) {
  try {
    const { phone } = req.body;
    if (!PHONE_REGEX.test(phone || "")) {
      return res.status(422).json({ code: "INVALID_PHONE", message: "Enter a valid 10-digit mobile number" });
    }

    // Cooldown/send-rate limits exist to protect the real SMS provider from
    // abuse. With MSG91 disabled there's no SMS being sent, so these limits
    // only get in the way of repeated logins/tests — skip them until
    // MSG91_ENABLED=true.
    if (isMsg91Configured()) {
      const cooldown = await redis.ttl(cooldownKey(phone));
      if (cooldown > 0) {
        return res.status(429).json({
          code: "RESEND_TOO_SOON",
          message: `Please wait ${cooldown}s before requesting another OTP`,
        });
      }

      const sends = await redis.incr(sendsKey(phone));
      if (sends === 1) await redis.expire(sendsKey(phone), OTP_SEND_WINDOW_SECONDS);
      if (sends > OTP_MAX_SENDS) {
        return res.status(429).json({ code: "TOO_MANY_REQUESTS", message: "Too many OTP requests. Try again later." });
      }
    }

    const otp = generateOtp();
    await redis.set(otpKey(phone), hashOtp(otp), { ex: OTP_TTL_SECONDS });
    await redis.del(attemptsKey(phone));
    if (isMsg91Configured()) {
      await redis.set(cooldownKey(phone), "1", { ex: OTP_RESEND_COOLDOWN_SECONDS });
    }

    if (isMsg91Configured()) {
      await sendOtpSms(phone, otp);
      res.json({ message: "OTP sent" });
    } else {
      // No MSG91 credentials configured — log the OTP for local testing and
      // return it in the response so login can still be completed in dev.
      console.log(`[OTP] ${phone} -> ${otp}`);
      res.json({ message: "OTP sent", otp });
    }
  } catch (err) {
    next(err);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const { phone, otp } = req.body;
    if (!PHONE_REGEX.test(phone || "") || !otp) {
      return res.status(422).json({ code: "INVALID_INPUT", message: "phone and otp are required" });
    }

    if (isMsg91Configured()) {
      const attempts = await redis.incr(attemptsKey(phone));
      if (attempts === 1) await redis.expire(attemptsKey(phone), OTP_TTL_SECONDS);
      if (attempts > OTP_MAX_ATTEMPTS) {
        await redis.del(otpKey(phone));
        return res.status(429).json({ code: "TOO_MANY_ATTEMPTS", message: "Too many attempts. Request a new OTP." });
      }

      const storedHash = await redis.get(otpKey(phone));
      if (!storedHash || !matchesHash(otp, storedHash)) {
        const attemptsLeft = Math.max(OTP_MAX_ATTEMPTS - attempts, 0);
        return res.status(401).json({
          code: "INVALID_OTP",
          message: storedHash ? `Invalid OTP. ${attemptsLeft} attempts left` : "OTP expired or not requested",
          attemptsLeft,
        });
      }

      await redis.del(otpKey(phone));
      await redis.del(attemptsKey(phone));
    } else {
      // MSG91 disabled (no real SMS provider live yet) — skip verification so
      // the login flow isn't blocked. Any code typed into the (unchanged) OTP
      // screen is accepted. Strict verification resumes automatically the
      // moment MSG91_ENABLED=true.
      console.log(`[OTP] MSG91 disabled — skipping verification for ${phone}`);
    }

    let user = await User.findOne({ phone });
    if (!user) {
      user = await User.create({ phone });
    }

    const accessToken = signAccessToken({ sub: user._id.toString(), role: user.role, phone: user.phone });
    const refreshToken = signRefreshToken({ sub: user._id.toString() });

    res.json({ user, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
}

module.exports = { requestOtp, verifyOtp };
