// Builds a compact page-number list with "..." truncation, e.g. [1, 2, 3, "...", 287].
// Shows every page when there aren't many; only truncates once it'd actually help.
export function getPageList(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const delta = 2;
  const kept = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      kept.push(i);
    }
  }

  const pages = [];
  let prev = null;
  for (const i of kept) {
    if (prev !== null && i - prev > 1) pages.push("...");
    pages.push(i);
    prev = i;
  }
  return pages;
}
