// One log line per request/response, for every route in the app — mounted
// first in app.js so nothing is missed. Listens on the response's "finish"
// event (fires after the whole request/response cycle, including any
// requireAuth middleware downstream) so req.auth is already populated by
// the time we read it, even though this middleware itself runs first.
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    const who = req.auth ? `${req.auth.role}:${req.auth.sub}` : "anon";
    console.log(`[api] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms) [${who}]`);
  });
  next();
}

module.exports = requestLogger;
