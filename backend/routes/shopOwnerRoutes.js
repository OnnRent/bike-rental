const express = require("express");
const { createShopOwner, getShopOwners, updateShopOwner, deleteShopOwner } = require("../controllers/shopOwnerController");
const requireAuth = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth(["admin"]));

router.get("/", getShopOwners);
router.post("/", createShopOwner);
router.patch("/:id", updateShopOwner);
router.delete("/:id", deleteShopOwner);

module.exports = router;
