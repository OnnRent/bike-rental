const net = require("net");

// Temporary diagnostic tool for the Railway SMTP ETIMEDOUT investigation —
// tests raw TCP connectivity to the actual SMTP host on the ports Gmail
// accepts, plus a plain HTTPS control, to tell us definitively which egress
// paths Railway's network actually allows instead of inferring from one
// error message. Safe to remove once the email transport question is settled.
function testTcpConnect(host, port, timeoutMs = 6000) {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = new net.Socket();
    let settled = false;

    function finish(result) {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({ host, port, ms: Date.now() - start, ...result });
    }

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish({ ok: true }));
    socket.once("timeout", () => finish({ ok: false, error: "ETIMEDOUT (no response at all — looks like a network-level block)" }));
    socket.once("error", (err) => finish({ ok: false, error: `${err.code || err.message}` }));
    socket.connect(port, host);
  });
}

async function runSmtpDiagnostics(req, res, next) {
  try {
    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    console.log(`[smtp-diag] Starting connectivity checks against ${host} ...`);

    const results = {};
    for (const port of [587, 465, 25]) {
      const r = await testTcpConnect(host, port);
      results[`smtp_${port}`] = r;
      console.log(`[smtp-diag] TCP ${host}:${port} — ${r.ok ? `OK (${r.ms}ms)` : `FAILED: ${r.error} (${r.ms}ms)`}`);
    }

    // Control test — if this also times out, the whole box has no outbound
    // network at all, which would point away from a port-specific block.
    let httpsControl;
    try {
      const start = Date.now();
      const resp = await fetch("https://api.razorpay.com", { method: "HEAD", signal: AbortSignal.timeout(6000) });
      httpsControl = { ok: true, status: resp.status, ms: Date.now() - start };
    } catch (err) {
      httpsControl = { ok: false, error: err.message };
    }
    results.https_control = httpsControl;
    console.log(`[smtp-diag] HTTPS control (api.razorpay.com) — ${httpsControl.ok ? `OK (${httpsControl.ms}ms)` : `FAILED: ${httpsControl.error}`}`);

    console.log("[smtp-diag] Done.");
    res.json({ host, results });
  } catch (err) {
    next(err);
  }
}

module.exports = { runSmtpDiagnostics };
