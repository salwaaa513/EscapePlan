export const PRICE_RANGES = [
  { id: 'all', label: 'Semua Harga' },
  { id: '0_10k', label: 'Gratis – Rp10.000' },
  { id: '10k_25k', label: 'Rp10.001 – Rp25.000' },
  { id: '25k_50k', label: 'Rp25.001 – Rp50.000' },
  { id: '50k_100k', label: 'Rp50.001 – Rp100.000' },
  { id: 'over_100k', label: '> Rp100.000' },
];

export function matchesPriceRange(price, rangeId) {
  const p = Number(price) || 0;
  switch (rangeId) {
    case '0_10k':
      return p >= 0 && p <= 10000;
    case '10k_25k':
      return p > 10000 && p <= 25000;
    case '25k_50k':
      return p > 25000 && p <= 50000;
    case '50k_100k':
      return p > 50000 && p <= 100000;
    case 'over_100k':
      return p > 100000;
    case 'all':
    default:
      return true;
  }
}

function scoreRecommended(dest) {
  const rating = Number(dest.rating) || 0;
  const price = Number(dest.price) || 0;
  const worshipPenalty = dest.category === 'Tempat Ibadah' ? 0.28 : 0;
  const freePenalty = price === 0 ? 0.08 : 0;
  return rating - worshipPenalty - freePenalty;
}

export function sortAndBalanceDestinations(list, sortBy = 'recommended') {
  if (!Array.isArray(list) || list.length === 0) return [];

  if (sortBy === 'nearest') {
    return [...list].sort(
      (a, b) =>
        (Number(a.distance_km) || 0) - (Number(b.distance_km) || 0) ||
        (Number(b.rating) || 0) - (Number(a.rating) || 0)
    );
  }

  if (sortBy === 'cheapest') {
    const sorted = [...list].sort(
      (a, b) =>
        (Number(a.price) || 0) - (Number(b.price) || 0) ||
        (Number(b.rating) || 0) - (Number(a.rating) || 0)
    );
    const paidCheap = sorted.filter((d) => (Number(d.price) || 0) > 0);
    const freeSpots = sorted.filter((d) => (Number(d.price) || 0) === 0);

    if (paidCheap.length === 0 || freeSpots.length === 0) return sorted;

    // Selang-seling spot berbayar murah dengan gratis agar tidak penuh "Gratis" semua
    const result = [];
    let pIdx = 0;
    let fIdx = 0;
    while (pIdx < paidCheap.length || fIdx < freeSpots.length) {
      if (pIdx < paidCheap.length) result.push(paidCheap[pIdx++]);
      if (pIdx < paidCheap.length) result.push(paidCheap[pIdx++]);
      if (fIdx < freeSpots.length) result.push(freeSpots[fIdx++]);
    }
    return result;
  }

  // Default: 'recommended' / 'rating'
  const scored = [...list].sort((a, b) => scoreRecommended(b) - scoreRecommended(a));
  const paidPool = scored.filter((d) => (Number(d.price) || 0) > 0);
  const freePool = scored.filter((d) => (Number(d.price) || 0) === 0);

  const result = [];
  const usedIds = new Set();

  const pickNext = (pool, lastCategory) => {
    // Cari yang kategorinya berbeda dari kartu sebelumnya
    const diffCat = pool.find(
      (d) => !usedIds.has(d.id) && d.category !== lastCategory
    );
    if (diffCat) return diffCat;
    return pool.find((d) => !usedIds.has(d.id)) || null;
  };

  let slot = 0;
  while (result.length < scored.length) {
    const lastCat = result.length > 0 ? result[result.length - 1].category : null;
    // Maksimal 1 spot gratis di tiap 3–4 kartu
    const preferFree = slot % 4 === 3;
    let chosen = null;

    if (preferFree) {
      chosen = pickNext(freePool, lastCat) || pickNext(paidPool, lastCat);
    } else {
      chosen = pickNext(paidPool, lastCat) || pickNext(freePool, lastCat);
    }

    if (!chosen) break;
    usedIds.add(chosen.id);
    result.push(chosen);
    slot += 1;
  }

  return result;
}

const PRIMARY_CATEGORIES = ['Cagar Alam', 'Bahari', 'Budaya', 'Taman Hiburan'];

// Acak yang bisa diulang: seed sama menghasilkan urutan sama
function makeRng(seed) {
  let a = (seed * 2654435761 + 12345) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SECONDARY_CATEGORIES = ['Tempat Ibadah', 'Pusat Perbelanjaan'];

export function buildDiversePackage(destinations, city, pkgId, variantSeed = 0) {
  if (!Array.isArray(destinations) || destinations.length === 0) return [];

  const cityDests = city
    ? destinations.filter((d) => d.city === city)
    : [...destinations];

  const pool = cityDests.length > 0 ? cityDests : destinations;
  const rng = makeRng(variantSeed);
  // Urutan kategori ikut diacak saat Acak Ulang (seed 0 tetap urutan baku)
  const categoryOrder =
    variantSeed === 0
      ? PRIMARY_CATEGORIES
      : [...PRIMARY_CATEGORIES].sort(() => rng() - 0.5);
  const chosen = [];
  const usedIds = new Set();
  const usedCategories = new Set();
  let secondaryCount = 0;
  let freeCount = 0;

  const canUse = (dest, { maxFree = 4, allowSecondary = true, allowRepeat = false } = {}) => {
    if (!dest || usedIds.has(dest.id)) return false;
    if (!allowRepeat && usedCategories.has(dest.category)) return false;
    const isSecondary = SECONDARY_CATEGORIES.includes(dest.category);
    if (isSecondary && (!allowSecondary || secondaryCount >= 1)) return false;
    if ((Number(dest.price) || 0) === 0 && freeCount >= maxFree) return false;
    return true;
  };

  const addDest = (dest) => {
    chosen.push(dest);
    usedIds.add(dest.id);
    usedCategories.add(dest.category);
    if (SECONDARY_CATEGORIES.includes(dest.category)) secondaryCount += 1;
    if ((Number(dest.price) || 0) === 0) freeCount += 1;
  };

  const pickFrom = (candidates, options = {}) => {
    const valid = candidates
      .filter((d) => canUse(d, options))
      .sort((a, b) => scoreRecommended(b) - scoreRecommended(a));
    if (valid.length === 0) return null;
    if (variantSeed === 0) return valid[0];
    // Acak Ulang: pilih acak dari calon terbaik yang lebih luas
    const topWindow = valid.slice(0, Math.min(8, valid.length));
    return topWindow[Math.floor(rng() * topWindow.length)];
  };

  if (pkgId === 'kantong_aman') {
    const under25k = pool.filter((d) => (Number(d.price) || 0) <= 25000);
    const paidCheap = under25k.filter((d) => (Number(d.price) || 0) > 0);

    // 3 spot berbayar murah dari kategori rekreasi utama
    for (const cat of categoryOrder) {
      if (chosen.length >= 3) break;
      const pick = pickFrom(
        paidCheap.filter((d) => d.category === cat),
        { maxFree: 0, allowSecondary: false }
      );
      if (pick) addDest(pick);
    }

    // Lengkapi hingga 3 spot (maksimal 1 spot Rp0)
    while (chosen.length < 3) {
      const pick =
        pickFrom(paidCheap, { maxFree: 0, allowSecondary: false }) ||
        pickFrom(under25k, { maxFree: 1, allowSecondary: true });
      if (!pick) break;
      addDest(pick);
    }
  } else if (pkgId === 'liburan_seimbang') {
    const cheap = pool.filter((d) => (Number(d.price) || 0) <= 15000);
    const mid = pool.filter(
      (d) => (Number(d.price) || 0) > 15000 && (Number(d.price) || 0) <= 50000
    );
    const iconic = pool.filter(
      (d) => (Number(d.price) || 0) > 25000 && (Number(d.price) || 0) <= 75000
    );
    const fallbackPaid = pool.filter(
      (d) => (Number(d.price) || 0) > 0 && (Number(d.price) || 0) <= 75000
    );

    const p1 = pickFrom(cheap, { maxFree: 1, allowSecondary: false });
    if (p1) addDest(p1);

    for (let i = 0; i < 2; i += 1) {
      const pm = pickFrom(mid, { maxFree: 0, allowSecondary: false });
      if (pm) addDest(pm);
    }

    const pi = pickFrom(iconic, { maxFree: 0, allowSecondary: false });
    if (pi) addDest(pi);

    while (chosen.length < 4) {
      const pf =
        pickFrom(fallbackPaid, { maxFree: 0, allowSecondary: false }) ||
        pickFrom(fallbackPaid, { maxFree: 0, allowSecondary: true }) ||
        pickFrom(pool, { maxFree: 1, allowSecondary: true });
      if (!pf) break;
      addDest(pf);
    }
  } else {
    // eksplorasi_penuh
    const premium = pool.filter((d) => (Number(d.price) || 0) >= 25000);
    const paidAll = pool.filter((d) => (Number(d.price) || 0) > 0);

    for (const cat of categoryOrder) {
      if (chosen.length >= 6) break;
      const pick =
        pickFrom(
          premium.filter((d) => d.category === cat),
          { maxFree: 0, allowSecondary: false }
        ) ||
        pickFrom(
          paidAll.filter((d) => d.category === cat),
          { maxFree: 0, allowSecondary: false }
        );
      if (pick) addDest(pick);
    }

    while (chosen.length < 6) {
      const pick =
        pickFrom(premium, { maxFree: 0, allowSecondary: true, allowRepeat: true }) ||
        pickFrom(paidAll, { maxFree: 0, allowSecondary: true, allowRepeat: true }) ||
        pickFrom(pool, { maxFree: 1, allowSecondary: true, allowRepeat: true });
      if (!pick) break;
      addDest(pick);
    }
  }

  return chosen;
}

// Susun ulang paket agar muat di budget; kosong bila satu tempat pun tidak muat
export function fitPackageToBudget(picks, cityPool, fits) {
  if (fits(picks)) return picks;
  const ranked = [...cityPool].sort((a, b) => scoreRecommended(b) - scoreRecommended(a));
  const candidates = [...picks, ...ranked];
  const chosen = [];
  // Putaran pertama menjaga variasi kategori, putaran kedua mengisi sisanya
  for (const strict of [true, false]) {
    for (const dest of candidates) {
      if (chosen.length >= picks.length) return chosen;
      if (chosen.some((c) => c.id === dest.id)) continue;
      if (strict && chosen.some((c) => c.category === dest.category)) continue;
      if (fits([...chosen, dest])) chosen.push(dest);
    }
  }
  return chosen;
}
