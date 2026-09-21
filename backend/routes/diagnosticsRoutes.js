const express = require("express");
const requireAuth = require("../middleware/auth");
const { runSmtpDiagnostics } = require("../controllers/diagnosticsController");

const router = express.Router();

router.get("/smtp", requireAuth(["admin"]), runSmtpDiagnostics);

module.exports = router;
