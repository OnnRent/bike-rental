const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    shopName: { type: String, required: true, trim: true },
    state: { type: String, required: true },
    city: { type: String, required: true },
    googleMapLink: { type: String, required: true, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Location", locationSchema);
