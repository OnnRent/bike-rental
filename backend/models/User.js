const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String },
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    phone: { type: String, required: true, unique: true },
    role: { type: String, enum: ["user", "shop_owner", "admin"], default: "user" },

    // Which shop hub (Location) a shop_owner is assigned to.
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Location", default: null },

    // Hashed with bcrypt — never select this by default, and never send it
    // to the client. A missing password means the profile is still
    // incomplete (see completeProfile / getPostLoginPath).
    password: { type: String, select: false },

    // DL number is stored here for now; per CLAUDE.md this must move to
    // client-side field-level encryption before this goes anywhere near production.
    dlNumber: { type: String },
    dlVerified: { type: Boolean, default: false },

    // Populated once DigiLocker verification is implemented. Never store the
    // raw Aadhaar number — DigiLocker reference + last 4 digits only.
    digilocker: {
      referenceId: { type: String },
      aadhaarLast4: { type: String },
      verifiedAt: { type: Date },
      raw: { type: mongoose.Schema.Types.Mixed },
    },
  },
  { timestamps: true },
);

// password is select:false so it never comes back by default, but a plain
// find() still leaves the key present as undefined — strip it explicitly and
// expose a safe hasPassword boolean instead so the frontend can gate on it.
userSchema.set("toJSON", {
  transform(doc, ret) {
    ret.hasPassword = Boolean(ret.password);
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
