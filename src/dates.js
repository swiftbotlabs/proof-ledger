const MON = "january february march april may june july august september october november december".split(" ");
// dates written as 28 June 2025, June 28, 2025 or 2025-06-28; returned as unix seconds at 00:00 UTC
export function datesOf(t) {
  const out = [], add = (i, y, m, d) => { const x = Date.UTC(+y, m, +d) / 1000; if (m >= 0 && +d > 0 && +d < 32) out.push([i, x]); };
  for (const m of t.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) add(m.index, m[1], m[2] - 1, m[3]);
  const mo = (s) => MON.findIndex((x) => x.startsWith(s.toLowerCase().slice(0, 3)));
  for (const m of t.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(20\d\d)\b/gi)) add(m.index, m[3], mo(m[2]), m[1]);
  for (const m of t.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/gi)) add(m.index, m[3], mo(m[1]), m[2]);
  return out.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
