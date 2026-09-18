const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ code: "UNAUTHENTICATED", message: "Missing token" });
  }

  try {
    req.auth = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ code: "UNAUTHENTICATED", message: "Invalid or expired token" });
  }
}

module.exports = requireAuth;
