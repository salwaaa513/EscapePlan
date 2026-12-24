import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_PATH = path.resolve(__dirname, '../public/data/destinations.json');

const SERPER_ENDPOINT = 'https://google.serper.dev/images';
const SAVE_EVERY = 20;
const REQUEST_DELAY_MS = 150;
const MIN_WIDTH = 600;

const BLOCKED_DOMAINS_OR_TOKENS = [
  'instagram.com',
  'fbcdn.net',
  'tiktok.com',
  'lookaside',
  'shutterstock',
  'alamy',
  'istockphoto',
  'dreamstime',
  'vecteezy',
  '123rf',
];

const BANNED_URL_KEYWORDS = ['logo', 'map', 'peta', '.svg'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isValidCandidate(item) {
  if (!item || typeof item !== 'object') return false;

  const url = String(item.imageUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return false;

  const width = Number(item.imageWidth) || 0;
  const height = Number(item.imageHeight) || 0;
  if (width < MIN_WIDTH || height <= 0) return false;
  if (width <= height) return false;

  let decoded = url;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    decoded = url;
  }
  const lower = decoded.toLowerCase();

  if (BLOCKED_DOMAINS_OR_TOKENS.some((token) => lower.includes(token))) {
    return false;
  }
  if (BANNED_URL_KEYWORDS.some((kw) => lower.includes(kw))) {
    return false;
  }

  return true;
}

async function searchSerperImage(query, apiKey) {
  const response = await fetch(SERPER_ENDPOINT, {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: query,
      gl: 'id',
      hl: 'id',
      num: 5,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `HTTP ${response.status} ${response.statusText}${
        errorText ? ` - ${errorText.slice(0, 200)}` : ''
      }`
    );
  }

  const data = await response.json();
  const images = Array.isArray(data?.images) ? data.images : [];
  const valid = images.find((item) => isValidCandidate(item));
  return valid ? String(valid.imageUrl).trim() : null;
}

async function saveDestinations(destinations) {
  await fs.writeFile(
    DATA_PATH,
    `${JSON.stringify(destinations, null, 2)}\n`,
    'utf8'
  );
}

async function main() {
  const apiKey = String(process.env.SERPER_API_KEY || '').trim();
  if (!apiKey) {
    console.error(
      'ERROR: Environment variable SERPER_API_KEY belum diatur atau kosong.'
    );
    console.error(
      'Atur dulu di PowerShell: $env:SERPER_API_KEY="API_KEY_KAMU"; node scripts/fetchSerperPhotos.mjs'
    );
    process.exit(1);
  }

  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const destinations = JSON.parse(raw);

  if (!Array.isArray(destinations)) {
    console.error('ERROR: Format public/data/destinations.json harus berupa array.');
    process.exit(1);
  }

  console.log(`Membaca ${destinations.length} destinasi dari public/data/destinations.json`);

  let updatedCount = 0;
  let keptCount = 0;
  let errorCount = 0;

  for (let i = 0; i < destinations.length; i += 1) {
    const dest = destinations[i];
    const query = `${dest.name || ''} ${dest.city || ''} wisata`
      .replace(/\s+/g, ' ')
      .trim();

    try {
      const foundUrl = await searchSerperImage(query, apiKey);
      if (foundUrl) {
        dest.image_url = foundUrl;
        updatedCount += 1;
        console.log(`[${i + 1}/${destinations.length}] OK    : ${dest.name} (${dest.city})`);
      } else {
        dest.image_url = dest.image_url ?? null;
        keptCount += 1;
        console.log(`[${i + 1}/${destinations.length}] SKIP  : ${dest.name} (tidak ada hasil lolos filter)`);
      }
    } catch (err) {
      errorCount += 1;
      console.error(
        `[${i + 1}/${destinations.length}] GAGAL : ${dest.name} -> ${err.message}`
      );
      if (String(err.message).includes('HTTP 401') || String(err.message).includes('HTTP 403')) {
        console.error('API Key ditolak oleh Serper.dev. Menyimpan progres dan menghentikan skrip.');
        await saveDestinations(destinations);
        process.exit(1);
      }
    }

    if ((i + 1) % SAVE_EVERY === 0) {
      await saveDestinations(destinations);
      console.log(`>> Progres disimpan (${i + 1}/${destinations.length} destinasi).`);
    }

    if (i < destinations.length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  await saveDestinations(destinations);

  console.log('--- SELESAI ---');
  console.log(`Total destinasi   : ${destinations.length}`);
  console.log(`Berhasil diperbarui: ${updatedCount}`);
  console.log(`Tetap/kosong      : ${keptCount}`);
  console.log(`Error request     : ${errorCount}`);
}

main().catch((err) => {
  console.error('Terjadi kesalahan tak terduga:', err);
  process.exit(1);
});
