const express = require("express");
const { createLocation, getLocations, updateLocation, deleteLocation } = require("../controllers/locationController");
const requireAuth = require("../middleware/auth");

const router = express.Router();

// Public: the User app's home page reads city coverage before login.
router.get("/", getLocations);

router.use(requireAuth(["admin"]));

router.post("/", createLocation);
router.patch("/:id", updateLocation);
router.delete("/:id", deleteLocation);

module.exports = router;
