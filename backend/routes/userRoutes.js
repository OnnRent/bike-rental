const express = require("express");
const { getUsers, createUser, getMe, completeProfile } = require("../controllers/userController");
const requireAuth = require("../middleware/auth");

const router = express.Router();

router.get("/", getUsers);
router.post("/", createUser);
router.get("/me", requireAuth(), getMe);
router.patch("/me/profile", requireAuth(), completeProfile);

module.exports = router;
