const CACHE_STORAGE_KEY = 'escapeplan_wiki_images_v1';

let memoryCache = null;
const inFlightRequests = new Map();

function loadCache() {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    memoryCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache;
}

function saveCacheEntry(cacheKey, value) {
  const cache = loadCache();
  cache[cacheKey] = value;
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Abaikan jika localStorage penuh atau dibatasi
  }
}

export function getCachedDestinationImage(name, city) {
  const cacheKey = `${name}__${city}`;
  const cache = loadCache();
  if (Object.prototype.hasOwnProperty.call(cache, cacheKey)) {
    return cache[cacheKey];
  }
  return undefined;
}

/**
 * Mengambil URL foto asli destinasi dari Wikipedia Indonesia API,
 * dengan fallback ke Wikimedia Commons Search API, serta menyimpan hasil ke localStorage.
 * Mengembalikan URL string jika ditemukan, atau null jika tidak ditemukan.
 * @param {string} name
 * @param {string} city
 * @returns {Promise<string|null>}
 */
export async function fetchRealDestinationImage(name, city = '') {
  if (!name) return null;

  const cacheKey = `${name}__${city}`;
  const cached = getCachedDestinationImage(name, city);
  if (cached !== undefined) {
    return cached;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    let imageUrl = null;

    // 1. Wikipedia Indonesia REST Summary API
    try {
      const wikiRes = await fetch(
        `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`
      );
      if (wikiRes.ok) {
        const wikiData = await wikiRes.json();
        const candidate =
          wikiData?.thumbnail?.source || wikiData?.originalimage?.source || null;
        if (candidate) {
          imageUrl = candidate;
        }
      }
    } catch {
      // Lanjut ke fallback Wikimedia Commons
    }

    // 2. Fallback: Wikimedia Commons Search API
    if (!imageUrl) {
      try {
        const searchTerm = `${name} ${city}`.trim();
        const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
          searchTerm
        )}&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=600&format=json&origin=*`;

        const commonsRes = await fetch(commonsUrl);
        if (commonsRes.ok) {
          const commonsData = await commonsRes.json();
          const pages = commonsData?.query?.pages;
          if (pages) {
            const firstPage = Object.values(pages)[0];
            const info = firstPage?.imageinfo?.[0];
            const candidate = info?.thumburl || info?.url || null;
            if (candidate && !candidate.toLowerCase().endsWith('.svg')) {
              imageUrl = candidate;
            }
          }
        }
      } catch {
        // Biarkan imageUrl = null untuk menampilkan placeholder bersih
      }
    }

    saveCacheEntry(cacheKey, imageUrl);
    inFlightRequests.delete(cacheKey);
    return imageUrl;
  })();

  inFlightRequests.set(cacheKey, requestPromise);
  return requestPromise;
}
