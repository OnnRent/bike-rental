const { OWN_PLACE_ID, OWN_DOMAIN } = require("../config/seoTargets");

const DATAFORSEO_BASE = "https://api.dataforseo.com/v3";

function isDataForSeoConfigured() {
  return Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD);
}

function authHeader() {
  const token = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
  return `Basic ${token}`;
}

async function postTask(path, task) {
  const response = await fetch(`${DATAFORSEO_BASE}${path}`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify([task]),
  });
  const data = await response.json();
  if (data.status_code !== 20000) {
    throw new Error(`DataForSEO request failed: ${data.status_code} ${data.status_message}`);
  }
  const taskResult = data.tasks?.[0];
  if (!taskResult || taskResult.status_code !== 20000) {
    throw new Error(`DataForSEO task failed: ${taskResult?.status_code} ${taskResult?.status_message}`);
  }
  return { result: taskResult.result?.[0] || null, cost: taskResult.cost || 0 };
}

// Google Maps (local pack) ranking for one keyword — confirmed live
// 2026-10-03: use location_name (not location_coordinate, which silently
// returned an empty task for Haldwani on this account/plan).
async function getMapsRanking(keyword, locationName) {
  const { result, cost } = await postTask("/serp/google/maps/live/advanced", {
    keyword,
    location_name: locationName,
    language_code: "en",
  });

  const items = result?.items || [];
  const ownIndex = items.findIndex((item) => item.place_id === OWN_PLACE_ID);
  const own = ownIndex >= 0 ? items[ownIndex] : null;

  // Competitors: everyone ranked above ONNRENT (or the top 5 overall if
  // ONNRENT isn't found at all), excluding ONNRENT itself.
  const competitorPoolEnd = ownIndex >= 0 ? ownIndex : 5;
  const topCompetitors = items
    .slice(0, Math.max(competitorPoolEnd, 5))
    .filter((item) => item.place_id !== OWN_PLACE_ID)
    .slice(0, 5)
    .map((item) => ({
      title: item.title,
      placeId: item.place_id || null,
      domain: item.contact_url || item.url || null,
      rankAbsolute: item.rank_absolute,
      rating: item.rating?.value ?? null,
      reviewCount: item.rating?.votes_count ?? null,
    }));

  return {
    maps: {
      found: Boolean(own),
      rankAbsolute: own?.rank_absolute ?? null,
      rating: own?.rating?.value ?? null,
      reviewCount: own?.rating?.votes_count ?? null,
      totalListings: items.length,
    },
    topCompetitors,
    cost,
  };
}

// Organic/website ranking for one keyword — looks for OWN_DOMAIN in the
// "organic" (and "local_pack") result types, ignoring ads/people-also-ask.
async function getOrganicRanking(keyword, locationName) {
  const { result, cost } = await postTask("/serp/google/organic/live/advanced", {
    keyword,
    location_name: locationName,
    language_code: "en",
    device: "mobile",
  });

  const items = (result?.items || []).filter((item) => ["organic", "local_pack"].includes(item.type));
  const own = items.find((item) => item.url && item.url.includes(OWN_DOMAIN));

  return {
    organic: {
      found: Boolean(own),
      rankAbsolute: own?.rank_absolute ?? null,
      url: own?.url ?? null,
      totalResults: items.length,
    },
    cost,
  };
}

module.exports = { isDataForSeoConfigured, getMapsRanking, getOrganicRanking };
