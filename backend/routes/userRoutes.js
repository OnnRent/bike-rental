const express = require("express");
const { getUsers, createUser, getMe, completeProfile, findOrCreateWalkInUser } = require("../controllers/userController");
const requireAuth = require("../middleware/auth");

const router = express.Router();

router.get("/", getUsers);
router.post("/", createUser);
router.get("/me", requireAuth(), getMe);
router.patch("/me/profile", requireAuth(), completeProfile);
router.post("/walkin", requireAuth(["shop_owner", "admin"]), findOrCreateWalkInUser);

module.exports = router;
