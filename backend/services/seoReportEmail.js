function rankBadge(rank, previousRank) {
  if (rank == null) return `<span style="color:#9aa3b2;">Not found</span>`;
  if (previousRank == null) return `<span style="color:#1A4BD1;font-weight:600;">#${rank}</span>`;
  const delta = previousRank - rank;
  if (delta === 0) return `<span style="color:#1A4BD1;font-weight:600;">#${rank}</span> <span style="color:#9aa3b2;">(no change)</span>`;
  const arrow = delta > 0 ? "▲" : "▼";
  const color = delta > 0 ? "#16a34a" : "#dc2626";
  return `<span style="color:#1A4BD1;font-weight:600;">#${rank}</span> <span style="color:${color};">${arrow} ${Math.abs(delta)}</span>`;
}

function findPreviousKeyword(previous, keyword) {
  return previous?.keywords?.find((entry) => entry.keyword === keyword) || null;
}

function buildKeywordRow(entry, previous) {
  const prevEntry = findPreviousKeyword(previous, entry.keyword);
  const mapsBadge = rankBadge(entry.maps?.rankAbsolute, prevEntry?.maps?.rankAbsolute);
  const organicBadge = rankBadge(entry.organic?.rankAbsolute, prevEntry?.organic?.rankAbsolute);
  const competitors = (entry.topCompetitors || [])
    .slice(0, 3)
    .map((c) => `${c.title} (#${c.rankAbsolute}${c.rating ? `, ${c.rating}★` : ""})`)
    .join(", ") || "—";

  return `
    <tr>
      <td style="padding:12px;border-bottom:1px solid #EEF2F7;font-weight:600;color:#1a1a1a;">${entry.keyword}</td>
      <td style="padding:12px;border-bottom:1px solid #EEF2F7;">${mapsBadge}</td>
      <td style="padding:12px;border-bottom:1px solid #EEF2F7;">${organicBadge}</td>
      <td style="padding:12px;border-bottom:1px solid #EEF2F7;color:#4b5563;font-size:13px;">${competitors}</td>
    </tr>`;
}

function buildSeoReportHtml({ snapshot, previous }) {
  const dateLabel = new Date(snapshot.date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const rows = snapshot.keywords.map((entry) => buildKeywordRow(entry, previous)).join("");
  const foundOnMaps = snapshot.keywords.filter((k) => k.maps?.found).length;

  return `
  <div style="font-family:Inter,Arial,sans-serif;background:#EEF2F7;padding:24px;">
    <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;">
      <div style="background:#1A4BD1;padding:24px;color:#ffffff;">
        <h1 style="margin:0;font-size:20px;">ONNRENT — Daily SEO Report</h1>
        <p style="margin:4px 0 0;opacity:0.85;font-size:13px;">${dateLabel} · Haldwani, Uttarakhand</p>
      </div>
      <div style="padding:20px 24px;">
        <p style="margin:0 0 16px;color:#4b5563;font-size:14px;">
          Found on Google Maps for <strong>${foundOnMaps}/${snapshot.keywords.length}</strong> tracked keywords today.
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <thead>
            <tr style="background:#EEF2F7;text-align:left;">
              <th style="padding:12px;font-size:12px;color:#6b7280;text-transform:uppercase;">Keyword</th>
              <th style="padding:12px;font-size:12px;color:#6b7280;text-transform:uppercase;">Maps Rank</th>
              <th style="padding:12px;font-size:12px;color:#6b7280;text-transform:uppercase;">Organic Rank</th>
              <th style="padding:12px;font-size:12px;color:#6b7280;text-transform:uppercase;">Top Competitors</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <p style="margin:20px 0 0;color:#9aa3b2;font-size:12px;">
          Ranks compare against the previous snapshot${previous ? ` (${new Date(previous.date).toLocaleDateString("en-IN")})` : " (no prior snapshot yet)"}.
          DataForSEO cost today: $${snapshot.costUsd.toFixed(4)}.
        </p>
      </div>
    </div>
  </div>`;
}

module.exports = { buildSeoReportHtml };
