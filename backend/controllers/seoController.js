const SeoSnapshot = require("../models/SeoSnapshot");
const { LOCATION_NAME, KEYWORDS } = require("../config/seoTargets");
const { isDataForSeoConfigured, getMapsRanking, getOrganicRanking } = require("../services/dataforseo");
const { sendViaResend } = require("../services/resendClient");
const { buildSeoReportHtml } = require("../services/seoReportEmail");

function requireCronSecret(req, res) {
  const provided = req.headers["x-cron-secret"] || req.query.secret;
  if (!process.env.CRON_SECRET || provided !== process.env.CRON_SECRET) {
    res.status(401).json({ code: "UNAUTHORIZED", message: "Invalid or missing cron secret" });
    return false;
  }
  return true;
}

async function runDailySweep() {
  const keywordResults = [];
  let costUsd = 0;

  for (const keyword of KEYWORDS) {
    const [mapsData, organicData] = await Promise.all([
      getMapsRanking(keyword, LOCATION_NAME),
      getOrganicRanking(keyword, LOCATION_NAME),
    ]);
    costUsd += mapsData.cost + organicData.cost;
    keywordResults.push({
      keyword,
      maps: mapsData.maps,
      organic: organicData.organic,
      topCompetitors: mapsData.topCompetitors,
    });
  }

  const snapshot = await SeoSnapshot.create({
    locationName: LOCATION_NAME,
    keywords: keywordResults,
    costUsd,
  });

  return snapshot;
}

// GET /api/seo/rankings?limit=14 — latest snapshots for the dashboard
async function getRankings(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 14, 60);
    const snapshots = await SeoSnapshot.find().sort({ date: -1 }).limit(limit).lean();
    res.json({ snapshots: snapshots.reverse() });
  } catch (error) {
    next(error);
  }
}

// GET /api/seo/competitors — most recent snapshot's per-keyword competitors
async function getCompetitors(req, res, next) {
  try {
    const latest = await SeoSnapshot.findOne().sort({ date: -1 }).lean();
    if (!latest) {
      return res.json({ date: null, keywords: [] });
    }
    res.json({
      date: latest.date,
      keywords: latest.keywords.map(({ keyword, maps, topCompetitors }) => ({ keyword, maps, topCompetitors })),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/seo/sweep — runs the DataForSEO sweep and stores a snapshot.
// Protected by CRON_SECRET (not a logged-in admin) so an external scheduler
// can call it directly.
async function triggerSweep(req, res, next) {
  if (!requireCronSecret(req, res)) return;
  try {
    if (!isDataForSeoConfigured()) {
      return res.status(500).json({ code: "NOT_CONFIGURED", message: "DataForSEO credentials are not set" });
    }
    const snapshot = await runDailySweep();
    res.json({ snapshot });
  } catch (error) {
    next(error);
  }
}

// POST /api/seo/daily-report — runs a fresh sweep (or reuses today's
// snapshot if one already ran) and emails the summary. Meant to be hit by
// the user's own external cron at 10am daily.
async function sendDailyReport(req, res, next) {
  if (!requireCronSecret(req, res)) return;
  try {
    if (!isDataForSeoConfigured()) {
      return res.status(500).json({ code: "NOT_CONFIGURED", message: "DataForSEO credentials are not set" });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    let snapshot = await SeoSnapshot.findOne({ date: { $gte: startOfDay } }).sort({ date: -1 });
    if (!snapshot) {
      snapshot = await runDailySweep();
    }

    const previous = await SeoSnapshot.findOne({ date: { $lt: snapshot.date } }).sort({ date: -1 }).lean();
    const html = buildSeoReportHtml({ snapshot: snapshot.toObject ? snapshot.toObject() : snapshot, previous });

    const recipient = process.env.SEO_REPORT_EMAIL;
    if (!recipient) {
      return res.status(500).json({ code: "NOT_CONFIGURED", message: "SEO_REPORT_EMAIL is not set" });
    }

    await sendViaResend({
      to: recipient,
      subject: `ONNRENT SEO Report — ${new Date(snapshot.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`,
      html,
    });

    res.json({ sent: true, snapshotId: snapshot._id });
  } catch (error) {
    next(error);
  }
}

module.exports = { getRankings, getCompetitors, triggerSweep, sendDailyReport };
