import fs from 'node:fs';
import path from 'node:path';

const CSV_PATH = path.resolve('src/data/tourism_with_id.csv');
const MODEL_PATH = path.resolve('src/data/kmeans_model.json');
const OUT_PATH = path.resolve('public/data/destinations.json');

const EARTH_RADIUS_KM = 6371;
const toRadians = (deg) => (deg * Math.PI) / 180;

function haversineKm(lat1, lon1, lat2, lon2) {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dPhi = toRadians(lat2 - lat1);
  const dLambda = toRadians(lon2 - lon1);
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseCsvRfc4180(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function normalizeCity(rawCity) {
  const clean = String(rawCity || '').trim();
  const lower = clean.toLowerCase();
  if (lower.includes('jakarta')) return 'Jakarta';
  if (lower.includes('bandung')) return 'Bandung';
  if (lower.includes('yogya') || lower === 'diy') return 'Yogyakarta';
  if (lower.includes('semarang')) return 'Semarang';
  if (lower.includes('surabaya')) return 'Surabaya';
  return clean;
}

function cleanDescription(rawDesc) {
  return String(rawDesc || '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length === 0) return 0;
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function predictCluster(price, distanceKm, category, model) {
  const logPrice = Math.log1p(Math.max(0, price));
  const zPrice = (logPrice - model.price_scaler.mean) / model.price_scaler.scale;
  const zDist = (distanceKm - model.dist_scaler.center) / model.dist_scaler.scale;
  const catVec = model.categories.map((cat) => (cat === category ? 1 : 0));
  const vec = [zPrice, zDist, ...catVec];

  let bestId = 0;
  let minDist = Infinity;

  model.centroids.forEach((centroid, idx) => {
    let sumSq = 0;
    for (let i = 0; i < vec.length; i += 1) {
      const diff = vec[i] - centroid[i];
      sumSq += diff * diff;
    }
    const dist = Math.sqrt(sumSq);
    if (dist < minDist) {
      minDist = dist;
      bestId = idx;
    }
  });

  return bestId;
}

function main() {
  const csvRaw = fs.readFileSync(CSV_PATH, 'utf8');
  const model = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf8'));

  const parsedRows = parseCsvRfc4180(csvRaw);
  const headers = parsedRows[0].map((h) => h.trim());
  const idx = Object.fromEntries(headers.map((h, i) => [h, i]));

  const seenIds = new Set();
  const records = [];

  for (let r = 1; r < parsedRows.length; r += 1) {
    const row = parsedRows[r];
    if (!row || row.length < 11) continue;

    const id = Number(row[idx.Place_Id]);
    if (Number.isNaN(id) || seenIds.has(id)) continue;
    seenIds.add(id);

    let lat = Number(row[idx.Lat]);
    const lng = Number(row[idx.Long]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

    if (lat > 0) lat = -lat;

    const city = normalizeCity(row[idx.City]);
    const name = String(row[idx.Place_Name] || '').trim();
    const description = cleanDescription(row[idx.Description]);
    const category = String(row[idx.Category] || '').trim();
    const price = Math.max(0, Math.round(Number(row[idx.Price]) || 0));
    const rating = Number(row[idx.Rating]) || 0;

    records.push({
      id,
      name,
      city,
      category,
      price,
      rating,
      lat,
      lng,
      description,
    });
  }

  // Hitung median koordinat per kota untuk koreksi anomali (> 100 km)
  const cityCoords = new Map();
  records.forEach((rec) => {
    if (!cityCoords.has(rec.city)) cityCoords.set(rec.city, { lats: [], lngs: [] });
    cityCoords.get(rec.city).lats.push(rec.lat);
    cityCoords.get(rec.city).lngs.push(rec.lng);
  });

  const cityMedians = new Map();
  cityCoords.forEach((coords, city) => {
    cityMedians.set(city, {
      lat: median(coords.lats),
      lng: median(coords.lngs),
    });
  });

  // Koreksi anomali & hitung distance_km valid per kota
  const validDistancesByCity = new Map();
  records.forEach((rec) => {
    const center = cityMedians.get(rec.city);
    const rawDist = haversineKm(rec.lat, rec.lng, center.lat, center.lng);
    rec.isAnomaly = rawDist > 100;
    if (rec.isAnomaly) {
      rec.lat = center.lat;
      rec.lng = center.lng;
    } else {
      if (!validDistancesByCity.has(rec.city)) validDistancesByCity.set(rec.city, []);
      validDistancesByCity.get(rec.city).push(rawDist);
    }
    rec.rawDist = rawDist;
  });

  const medianDistByCity = new Map();
  validDistancesByCity.forEach((dists, city) => {
    medianDistByCity.set(city, median(dists));
  });

  const finalDestinations = records.map((rec) => {
    const distKm = rec.isAnomaly
      ? medianDistByCity.get(rec.city) || 0
      : rec.rawDist;
    const roundedDist = Number(distKm.toFixed(2));
    const cluster = predictCluster(rec.price, roundedDist, rec.category, model);
    const profile = model.cluster_profiles[String(cluster)];

    return {
      id: rec.id,
      name: rec.name,
      city: rec.city,
      category: rec.category,
      price: rec.price,
      rating: rec.rating,
      lat: Number(rec.lat.toFixed(6)),
      lng: Number(rec.lng.toFixed(6)),
      distance_km: roundedDist,
      cluster,
      cluster_id: cluster,
      cluster_name: profile ? profile.name : `Klaster ${cluster}`,
      is_free: rec.price === 0,
      description: rec.description,
      image: null,
    };
  });

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(finalDestinations, null, 2), 'utf8');

  const cityCounts = {};
  finalDestinations.forEach((d) => {
    cityCounts[d.city] = (cityCounts[d.city] || 0) + 1;
  });

  console.log('Total destinations exported:', finalDestinations.length);
  console.log('Counts by city:', JSON.stringify(cityCounts));
}

main();
