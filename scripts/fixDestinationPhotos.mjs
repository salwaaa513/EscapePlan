import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_PATH = path.resolve(__dirname, '../public/data/destinations.json');

const USER_AGENT =
  'EscapePlanPhotoFixer/1.0 (educational travel planner; https://escapeplan.local)';

const BANNED_PATTERN =
  /\b(map|peta|locator|lokasi|logo|flag|lambang|coat[_ ]of[_ ]arms|toilet|wc|restroom|portrait|selfie|poster|flyer|brochure|ticket|tiket|karcis|qr|screenshot|diagram|chart|emblem|seal|icon|stamp|signature|tanda[_ ]tangan|plakat|prasasti|papan[_ ]nama|spanduk|banner|denah|sketsa|sketch|floorplan|route|rute|grafik)\b|\.(svg|pdf|tif|tiff|djvu|gif|ogv|webm)(\?|$)/i;

const BANNED_URL_SUBSTRINGS = [
  'map',
  'peta',
  'locator',
  'lokasi',
  'logo',
  'flag',
  'lambang',
  'coat_of_arms',
  'toilet',
  'portrait',
  '.svg',
  '.pdf',
];

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIN_WIDTH = 400;
const MIN_ASPECT_RATIO = 0.72;
const MAX_ASPECT_RATIO = 3.2;
// Wikimedia standard thumbnail bucket (>= 800px; 800px returns HTTP 400 on Wikimedia CDN)
const TARGET_THUMB_WIDTH = 960;
const CONCURRENCY = 3;
const BATCH_DELAY_MS = 160;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stripQuery(url) {
  if (!url || typeof url !== 'string') return '';
  return url.split('?')[0].trim();
}

function isBadImageUrl(url) {
  if (!url || typeof url !== 'string') return true;
  const trimmed = stripQuery(url);
  if (!trimmed) return true;
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }
  const lower = decoded.toLowerCase();
  if (BANNED_URL_SUBSTRINGS.some((token) => lower.includes(token))) {
    return true;
  }
  if (BANNED_PATTERN.test(decoded)) {
    return true;
  }
  return false;
}

function upgradeWikimediaThumb(url, targetWidth = TARGET_THUMB_WIDTH) {
  const clean = stripQuery(url);
  if (!clean) return clean;
  if (
    !(clean.includes('upload.wikimedia.org') || clean.includes('thumb.wikimedia.org')) ||
    !clean.includes('/thumb/')
  ) {
    return clean;
  }
  const bucket = targetWidth >= 1200 ? 1280 : 960;
  return clean.replace(/\/(\d+)px-([^/]+)$/, (match, widthStr, filename) => {
    const current = Number(widthStr);
    if (!Number.isFinite(current) || current >= bucket) return match;
    return `/${bucket}px-${filename}`;
  });
}

function cleanNameVariants(dest) {
  const raw = String(dest.name || '').trim();
  const city = String(dest.city || '').trim();
  const noParens = raw.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const noCitySuffix = city
    ? noParens.replace(new RegExp(`\\s+${city}$`, 'i'), '').trim()
    : noParens;
  const variants = new Set();
  if (raw) variants.add(raw);
  if (noParens) variants.add(noParens);
  if (noCitySuffix && noCitySuffix.length >= 4) variants.add(noCitySuffix);
  if (noCitySuffix && city) {
    variants.add(`${noCitySuffix} ${city}`);
    variants.add(`${noCitySuffix}, ${city}`);
  }
  // Variasi nama populer
  if (/^Wisata\s+/i.test(noCitySuffix)) {
    variants.add(noCitySuffix.replace(/^Wisata\s+/i, '').trim());
  }
  if (/^Kawasan\s+/i.test(noCitySuffix)) {
    variants.add(noCitySuffix.replace(/^Kawasan\s+/i, '').trim());
  }
  if (/^Monumen\s+/i.test(noCitySuffix)) {
    variants.add(noCitySuffix.replace(/^Monumen\s+/i, '').trim());
  }
  return Array.from(variants).filter((v) => v.length >= 3);
}

function isValidDims(width, height) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w < MIN_WIDTH || h <= 0) return false;
  const ratio = w / h;
  return ratio >= MIN_ASPECT_RATIO && ratio <= MAX_ASPECT_RATIO;
}

async function fetchJsonWithRetry(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (res.status === 429 || res.status === 503 || res.status === 502) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.error) return null;
      return data;
    } catch {
      if (attempt < retries) await sleep(600 * (attempt + 1));
    }
  }
  return null;
}

// Tahap 1: Batch query ke Wikipedia Indonesia & Inggris (prop=pageimages, super cepat, bebas CirrusSearch)
async function batchWikiPageImages(titles, lang = 'id') {
  const map = new Map();
  const uniqueTitles = Array.from(new Set(titles.filter(Boolean)));
  const CHUNK_SIZE = 25;

  for (let i = 0; i < uniqueTitles.length; i += CHUNK_SIZE) {
    const chunk = uniqueTitles.slice(i, i + CHUNK_SIZE);
    const params = new URLSearchParams({
      action: 'query',
      titles: chunk.join('|'),
      prop: 'pageimages|info',
      piprop: 'thumbnail|original',
      pithumbsize: String(TARGET_THUMB_WIDTH),
      redirects: '1',
      format: 'json',
      origin: '*',
    });
    const url = `https://${lang}.wikipedia.org/w/api.php?${params.toString()}`;
    const data = await fetchJsonWithRetry(url);
    const query = data?.query;
    if (!query?.pages) {
      await sleep(BATCH_DELAY_MS);
      continue;
    }

    const normMap = new Map();
    for (const n of query.normalized || []) normMap.set(n.to, n.from);
    const redirMap = new Map();
    for (const r of query.redirects || []) redirMap.set(r.to, r.from);

    for (const page of Object.values(query.pages)) {
      if (page?.missing !== undefined) continue;
      const thumb = page?.thumbnail;
      const orig = page?.original;
      const candidate = thumb || orig;
      if (!candidate?.source) continue;

      const src = upgradeWikimediaThumb(candidate.source, TARGET_THUMB_WIDTH);
      if (isBadImageUrl(src)) continue;
      if (!isValidDims(candidate.width, candidate.height)) continue;

      const keys = new Set([page.title]);
      const rFrom = redirMap.get(page.title);
      if (rFrom) keys.add(rFrom);
      for (const k of Array.from(keys)) {
        const nFrom = normMap.get(k);
        if (nFrom) keys.add(nFrom);
      }
      for (const k of keys) {
        map.set(k.toLowerCase(), {
          url: src,
          width: candidate.width,
          height: candidate.height,
          source: `${lang}.wikipedia`,
        });
      }
    }

    await sleep(100);
  }

  return map;
}

// Tahap 2: Prefix search di Wikimedia Commons (File:) dan Wikipedia ID (artikel)
function tokenize(str) {
  const stop = new Set([
    'wisata',
    'kota',
    'taman',
    'indonesia',
    'di',
    'dan',
    'the',
    'of',
    'file',
    'jpg',
    'jpeg',
    'png',
    'webp',
    'bandung',
    'yogyakarta',
    'jogja',
    'jakarta',
    'semarang',
    'surabaya',
    'jawa',
    'barat',
    'tengah',
    'timur',
  ]);
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w));
}

function titleMatchesDest(title, dest) {
  const titleLower = String(title || '').toLowerCase();
  const tokens = tokenize(dest.name);
  if (tokens.length === 0) return true;
  let hits = 0;
  for (const tok of tokens) {
    if (titleLower.includes(tok)) hits += 1;
  }
  return hits >= Math.min(1, tokens.length);
}

async function searchPrefixWiki(dest, lang = 'id') {
  const nameClean = String(dest.name || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(new RegExp(`\\s+${dest.city}$`, 'i'), '')
    .trim();
  if (nameClean.length < 4) return null;

  const params = new URLSearchParams({
    action: 'query',
    generator: 'prefixsearch',
    gpsnamespace: '0',
    gpssearch: nameClean,
    gpslimit: '5',
    prop: 'pageimages',
    piprop: 'thumbnail|original',
    pithumbsize: String(TARGET_THUMB_WIDTH),
    format: 'json',
    origin: '*',
  });
  const url = `https://${lang}.wikipedia.org/w/api.php?${params.toString()}`;
  const data = await fetchJsonWithRetry(url);
  const pages = Object.values(data?.query?.pages || {}).sort(
    (a, b) => (a.index || 99) - (b.index || 99)
  );
  for (const page of pages) {
    if (!titleMatchesDest(page.title, dest)) continue;
    const cand = page?.thumbnail || page?.original;
    if (!cand?.source) continue;
    const src = upgradeWikimediaThumb(cand.source, TARGET_THUMB_WIDTH);
    if (isBadImageUrl(src)) continue;
    if (!isValidDims(cand.width, cand.height)) continue;
    return { url: src, source: `${lang}.wiki-prefix` };
  }
  return null;
}

async function searchCommonsPrefix(dest, usedUrls) {
  const nameClean = String(dest.name || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(new RegExp(`\\s+${dest.city}$`, 'i'), '')
    .trim();
  const queries = Array.from(
    new Set([
      `${nameClean} ${dest.city}`.trim(),
      nameClean,
    ])
  ).filter((q) => q.length >= 4);

  for (const q of queries) {
    const params = new URLSearchParams({
      action: 'query',
      generator: 'prefixsearch',
      gpsnamespace: '6',
      gpssearch: q,
      gpslimit: '8',
      prop: 'imageinfo',
      iiprop: 'url|size|mime',
      iiurlwidth: String(TARGET_THUMB_WIDTH),
      format: 'json',
      origin: '*',
    });
    const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
    const data = await fetchJsonWithRetry(url);
    const pages = Object.values(data?.query?.pages || {});

    const candidates = [];
    for (const page of pages) {
      const title = page?.title || '';
      const info = page?.imageinfo?.[0];
      if (!info) continue;
      if (!ALLOWED_MIMES.has(String(info.mime || '').toLowerCase())) continue;
      if (!titleMatchesDest(title, dest)) continue;
      if (!isValidDims(info.width, info.height)) continue;

      const rawUrl =
        info.width >= TARGET_THUMB_WIDTH
          ? info.thumburl || info.url
          : info.url || info.thumburl;
      const cleanUrl = upgradeWikimediaThumb(rawUrl, TARGET_THUMB_WIDTH);
      if (isBadImageUrl(title) || isBadImageUrl(cleanUrl)) continue;
      if (usedUrls.has(cleanUrl)) continue;

      const ratio = info.width / info.height;
      const score =
        (info.width >= 960 ? 10 : 0) +
        (ratio >= 1.2 && ratio <= 1.9 ? 8 : 0) +
        (title.toLowerCase().includes(String(dest.city || '').toLowerCase()) ? 5 : 0);

      candidates.push({ url: cleanUrl, score, source: 'commons-prefix' });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.score - a.score);
      return candidates[0];
    }
  }
  return null;
}

async function searchCommonsCategory(dest, usedUrls) {
  const nameClean = String(dest.name || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, '_')
    .trim();
  const params = new URLSearchParams({
    action: 'query',
    generator: 'categorymembers',
    gcmtitle: `Category:${nameClean}`,
    gcmtype: 'file',
    gcmlimit: '10',
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    iiurlwidth: String(TARGET_THUMB_WIDTH),
    format: 'json',
    origin: '*',
  });
  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const data = await fetchJsonWithRetry(url);
  const pages = Object.values(data?.query?.pages || {});

  const candidates = [];
  for (const page of pages) {
    const title = page?.title || '';
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    if (!ALLOWED_MIMES.has(String(info.mime || '').toLowerCase())) continue;
    if (!isValidDims(info.width, info.height)) continue;
    const rawUrl =
      info.width >= TARGET_THUMB_WIDTH
        ? info.thumburl || info.url
        : info.url || info.thumburl;
    const cleanUrl = upgradeWikimediaThumb(rawUrl, TARGET_THUMB_WIDTH);
    if (isBadImageUrl(title) || isBadImageUrl(cleanUrl)) continue;
    if (usedUrls.has(cleanUrl)) continue;
    const ratio = info.width / info.height;
    const score = (info.width >= 960 ? 10 : 0) + (ratio >= 1.2 && ratio <= 1.9 ? 8 : 0);
    candidates.push({ url: cleanUrl, score, source: 'commons-category' });
  }
  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }
  return null;
}

async function main() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const destinations = JSON.parse(raw);

  if (!Array.isArray(destinations)) {
    throw new Error('destinations.json harus berupa array.');
  }

  console.log(`Membaca ${destinations.length} destinasi dari destinations.json`);

  const urlCounts = new Map();
  for (const d of destinations) {
    if (d.image_url) urlCounts.set(d.image_url, (urlCounts.get(d.image_url) || 0) + 1);
  }

  const usedUrls = new Set();
  const toFix = [];
  let keptValid = 0;
  let upgradedOnly = 0;

  for (let i = 0; i < destinations.length; i += 1) {
    const d = destinations[i];
    const cur = d.image_url || '';
    const isDup = cur && (urlCounts.get(cur) || 0) > 1;
    if (!cur || isBadImageUrl(cur) || isDup) {
      toFix.push(i);
    } else {
      const upgraded = upgradeWikimediaThumb(cur, TARGET_THUMB_WIDTH);
      if (upgraded !== cur) {
        d.image_url = upgraded;
        upgradedOnly += 1;
      } else {
        keptValid += 1;
      }
      usedUrls.add(d.image_url);
    }
  }

  console.log(
    `Tetap valid: ${keptValid} | Upgrade resolusi: ${upgradedOnly} | Perlu dicari: ${toFix.length}`
  );

  // Tahap 1: Batch lookup semua varian nama di id.wikipedia.org
  const allVariants = [];
  const destVariants = new Map();
  for (const idx of toFix) {
    const vars = cleanNameVariants(destinations[idx]);
    destVariants.set(idx, vars);
    allVariants.push(...vars);
  }

  console.log(`Tahap 1: Batch lookup ${allVariants.length} varian judul di Wikipedia Indonesia...`);
  const idMap = await batchWikiPageImages(allVariants, 'id');
  console.log(`Wikipedia ID mengembalikan ${idMap.size} entri gambar valid.`);

  let fixedId = 0;
  const remainingAfterId = [];
  for (const idx of toFix) {
    const vars = destVariants.get(idx);
    let found = null;
    for (const v of vars) {
      const hit = idMap.get(v.toLowerCase());
      if (hit && !usedUrls.has(hit.url)) {
        found = hit;
        break;
      }
    }
    if (found) {
      destinations[idx].image_url = found.url;
      usedUrls.add(found.url);
      fixedId += 1;
    } else {
      remainingAfterId.push(idx);
    }
  }
  console.log(`Berhasil dari Wikipedia ID batch: ${fixedId} | Sisa: ${remainingAfterId.length}`);

  // Tahap 2: Batch lookup sisa ke en.wikipedia.org
  const enVariants = [];
  for (const idx of remainingAfterId) {
    enVariants.push(...destVariants.get(idx));
  }
  console.log(`Tahap 2: Batch lookup ${enVariants.length} varian judul di Wikipedia Inggris...`);
  const enMap = await batchWikiPageImages(enVariants, 'en');
  let fixedEn = 0;
  const remainingAfterEn = [];
  for (const idx of remainingAfterId) {
    const vars = destVariants.get(idx);
    let found = null;
    for (const v of vars) {
      const hit = enMap.get(v.toLowerCase());
      if (hit && !usedUrls.has(hit.url)) {
        found = hit;
        break;
      }
    }
    if (found) {
      destinations[idx].image_url = found.url;
      usedUrls.add(found.url);
      fixedEn += 1;
    } else {
      remainingAfterEn.push(idx);
    }
  }
  console.log(`Berhasil dari Wikipedia EN batch: ${fixedEn} | Sisa: ${remainingAfterEn.length}`);

  // Tahap 3: Prefix search Wikipedia ID + Commons Category + Commons Prefix untuk sisanya
  console.log(`Tahap 3: Pencarian prefix Wikipedia & Wikimedia Commons untuk ${remainingAfterEn.length} destinasi...`);
  let fixedPrefix = 0;
  let notFound = 0;

  for (let start = 0; start < remainingAfterEn.length; start += CONCURRENCY) {
    const slice = remainingAfterEn.slice(start, start + CONCURRENCY);
    const results = await Promise.all(
      slice.map(async (idx) => {
        const dest = destinations[idx];
        let match = await searchPrefixWiki(dest, 'id');
        if (match && usedUrls.has(match.url)) match = null;
        if (!match) match = await searchCommonsCategory(dest, usedUrls);
        if (!match) match = await searchCommonsPrefix(dest, usedUrls);
        return { idx, match };
      })
    );

    for (const { idx, match } of results) {
      if (match && !usedUrls.has(match.url)) {
        destinations[idx].image_url = match.url;
        usedUrls.add(match.url);
        fixedPrefix += 1;
      } else {
        destinations[idx].image_url = null;
        notFound += 1;
      }
    }

    const done = Math.min(start + CONCURRENCY, remainingAfterEn.length);
    if (done % 30 === 0 || done === remainingAfterEn.length) {
      console.log(
        `Progres Tahap 3: ${done}/${remainingAfterEn.length} (berhasil: ${fixedPrefix}, fallback: ${notFound})`
      );
    }
    if (start + CONCURRENCY < remainingAfterEn.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  await fs.writeFile(
    DATA_PATH,
    `${JSON.stringify(destinations, null, 2)}\n`,
    'utf8'
  );

  const totalFixed = fixedId + fixedEn + fixedPrefix;
  console.log('--- SELESAI ---');
  console.log(`Total destinasi: ${destinations.length}`);
  console.log(`Berhasil diperbaiki total: ${totalFixed} (Wiki ID: ${fixedId}, Wiki EN: ${fixedEn}, Prefix/Category: ${fixedPrefix})`);
  console.log(`Upgrade thumbnail saja: ${upgradedOnly}`);
  console.log(`Tetap valid sebelumnya: ${keptValid}`);
  console.log(`Fallback ke kurasi/kategori HD: ${notFound}`);
}

main().catch((err) => {
  console.error('Gagal menjalankan fixDestinationPhotos:', err);
  process.exit(1);
});
