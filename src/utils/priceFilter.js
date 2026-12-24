// Filter harga & jarak: budget di beranda menjadi batas maksimal per orang,
// pilihan rentang hanya mempersempit di bawah batas itu.

export const formatRupiah = (n) => `Rp${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;

export function budgetCap(totalBudget, groupSize = 1) {
  const total = Number(totalBudget);
  if (!total || total <= 0) return null;
  return Math.floor(total / Math.max(1, Number(groupSize) || 1));
}

const RANGES = [
  { id: 'free', label: 'Gratis', min: 0, test: (p) => p === 0 },
  { id: '1_25k', label: 'Rp1–25rb', min: 1, test: (p) => p > 0 && p <= 25000 },
  { id: '25k_50k', label: 'Rp25–50rb', min: 25001, test: (p) => p > 25000 && p <= 50000 },
  { id: '50k_100k', label: 'Rp50–100rb', min: 50001, test: (p) => p > 50000 && p <= 100000 },
  { id: 'over_100k', label: '> Rp100rb', min: 100001, test: (p) => p > 100000 },
];

export function priceOptions(cap) {
  const all = { id: 'all', label: cap === null ? 'Semua Harga' : `Semua ≤ ${formatRupiah(cap)}` };
  return [all, ...RANGES.filter((r) => cap === null || r.min <= cap)];
}

export function matchesPrice(price, rangeId, cap) {
  const p = Number(price) || 0;
  if (cap !== null && p > cap) return false;
  const range = RANGES.find((r) => r.id === rangeId);
  return range ? range.test(p) : true;
}

export const DISTANCE_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'near', label: 'Dekat (< 5 km)' },
  { id: 'medium', label: 'Sedang (5–15 km)' },
  { id: 'far', label: 'Jauh (> 15 km)' },
];

export function matchesDistance(km, pref) {
  if (pref === 'near') return km < 5;
  if (pref === 'medium') return km >= 5 && km <= 15;
  if (pref === 'far') return km > 15;
  return true;
}
