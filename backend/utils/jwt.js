const jwt = require("jsonwebtoken");

function signAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1d" });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: "30d" });
}

// Lets an external fetcher (WhatsApp/MSG91's servers, which can't send our
// Bearer header) pull one booking's invoice PDF via a plain URL, without
// opening up the authenticated /invoice route. Short-lived and scoped to a
// single bookingId — never a general-purpose auth token.
function signInvoiceLinkToken(bookingId) {
  return jwt.sign({ bookingId, scope: "invoice" }, process.env.JWT_SECRET, { expiresIn: "24h" });
}

function verifyInvoiceLinkToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.scope !== "invoice" || !payload.bookingId) {
    throw new Error("Invalid invoice link token");
  }
  return payload;
}

module.exports = { signAccessToken, signRefreshToken, signInvoiceLinkToken, verifyInvoiceLinkToken };
