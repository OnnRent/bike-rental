const mongoose = require("mongoose");

// One document per day the SEO job runs. Keeping full history (not just
// "latest") is what makes day-over-day/week-over-week comparison possible
// later without needing a separate aggregation store.
const competitorSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    placeId: { type: String, default: null },
    domain: { type: String, default: null },
    rankAbsolute: { type: Number, required: true },
    rating: { type: Number, default: null },
    reviewCount: { type: Number, default: null },
  },
  { _id: false },
);

const keywordResultSchema = new mongoose.Schema(
  {
    keyword: { type: String, required: true },
    maps: {
      found: { type: Boolean, default: false },
      rankAbsolute: { type: Number, default: null },
      rating: { type: Number, default: null },
      reviewCount: { type: Number, default: null },
      totalListings: { type: Number, default: null },
    },
    organic: {
      found: { type: Boolean, default: false },
      rankAbsolute: { type: Number, default: null },
      url: { type: String, default: null },
      totalResults: { type: Number, default: null },
    },
    topCompetitors: { type: [competitorSchema], default: [] },
  },
  { _id: false },
);

const seoSnapshotSchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now, index: true },
    locationName: { type: String, required: true },
    keywords: { type: [keywordResultSchema], default: [] },
    costUsd: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SeoSnapshot", seoSnapshotSchema);
