const express = require("express");
const requireAuth = require("../middleware/auth");
const { getRankings, getCompetitors, triggerSweep, sendDailyReport } = require("../controllers/seoController");

const router = express.Router();

// Dashboard reads — admin only, normal JWT auth.
router.get("/rankings", requireAuth(["admin"]), getRankings);
router.get("/competitors", requireAuth(["admin"]), getCompetitors);

// Cron-triggered writes — authenticated via CRON_SECRET (x-cron-secret
// header or ?secret=) instead of a login session, so an external scheduler
// can call these directly.
router.post("/sweep", triggerSweep);
router.post("/daily-report", sendDailyReport);

module.exports = router;
