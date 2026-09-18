const express = require("express");
const { getBikes, createBike } = require("../controllers/bikeController");

const router = express.Router();

router.get("/", getBikes);
router.post("/", createBike);

module.exports = router;
