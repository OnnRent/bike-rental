const jwt = require("jsonwebtoken");

function requireAuth(allowedRoles) {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ code: "UNAUTHENTICATED", message: "Missing token" });
    }

    try {
      req.auth = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ code: "UNAUTHENTICATED", message: "Invalid or expired token" });
    }

    if (allowedRoles && !allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ code: "FORBIDDEN", message: "You don't have access to this resource" });
    }

    next();
  };
}

module.exports = requireAuth;
