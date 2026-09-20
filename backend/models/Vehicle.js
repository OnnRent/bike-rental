const mongoose = require("mongoose");

const shopListingSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Location", required: true },
    quantity: { type: Number, default: 1, min: 0 },
    dailyRate: { type: Number, required: true, min: 0 },
    weeklyDiscount: { type: Number, default: 0, min: 0, max: 100 },
    deposit: { type: Number, default: 0, min: 0 },
    // Charged per hour of late return, up to the grace window (see the
    // return-inspection late-fee tiers); beyond the grace window a full
    // day (dailyRate) is charged instead.
    extraHourRate: { type: Number, default: 0, min: 0 },
    minDurationHours: { type: Number, default: 4, min: 1 },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const vehicleSchema = new mongoose.Schema(
  {
    // Source of truth is backend/data/indianVehicles.json — brandKey + modelName
    // key into it so specs are never hand-typed and stay consistent catalogue-wide.
    brandKey: { type: String, required: true },
    modelName: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, required: true },

    category: { type: String, enum: ["Scooter", "Cruiser / Geared", "E-Bike", "Premium"], required: true },
    spec: { type: String, required: true },
    specSub: { type: String },
    transmission: { type: String, required: true },
    transmissionSub: { type: String },
    year: { type: Number, required: true },
    badge: { type: String, enum: ["verified", "fastCharge", "speed", null], default: null },

    // Populated later by each shop owner via their own add-to-shop API call.
    shops: { type: [shopListingSchema], default: [] },

    // Populated later once photo upload is wired up — always exactly 4 slots.
    images: {
      type: [String],
      default: () => [null, null, null, null],
      validate: {
        validator: (arr) => arr.length === 4,
        message: "images must have exactly 4 slots",
      },
    },
  },
  { timestamps: true },
);

vehicleSchema.index({ brandKey: 1, modelName: 1, year: 1 }, { unique: true });

module.exports = mongoose.model("Vehicle", vehicleSchema);
