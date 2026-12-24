import kmeansModel from '../data/kmeans_model.json';

const EARTH_RADIUS_KM = 6371;

const toRadians = (deg) => (deg * Math.PI) / 180;

/**
 * Menghitung jarak Haversine antara dua koordinat geografis dalam kilometer.
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number}
 */
export function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const phi1 = toRadians(Number(lat1) || 0);
  const phi2 = toRadians(Number(lat2) || 0);
  const deltaPhi = toRadians((Number(lat2) || 0) - (Number(lat1) || 0));
  const deltaLambda = toRadians((Number(lon2) || 0) - (Number(lon1) || 0));

  const a =
    Math.sin(deltaPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

/**
 * Memetakan preferensi jarak UI ke nilai representatif (km) untuk inferensi klaster.
 * @param {'all'|'near'|'medium'|'far'} distancePref
 * @returns {number}
 */
export function getRepresentativeDistance(distancePref) {
  switch (distancePref) {
    case 'near':
      return 3;
    case 'medium':
      return 10;
    case 'far':
      return 25;
    default:
      return 10;
  }
}

/**
 * Memprediksi klaster K-Means (k=8) secara client-side menggunakan parameter
 * StandardScaler (log1p price), RobustScaler (jarak), One-Hot Encoding kategori,
 * dan jarak Euclidean minimum terhadap 8 centroid.
 * @param {number} price
 * @param {number} distanceKm
 * @param {string} category
 * @returns {{ clusterId: number, distance: number, profile: object, vector: number[] }}
 */
export function predictCluster(price, distanceKm, category) {
  const safePrice = Math.max(0, Number(price) || 0);
  const safeDist = Math.max(0, Number(distanceKm) || 0);

  const logPrice = Math.log1p(safePrice);
  const zPrice =
    (logPrice - kmeansModel.price_scaler.mean) / kmeansModel.price_scaler.scale;
  const zDist =
    (safeDist - kmeansModel.dist_scaler.center) / kmeansModel.dist_scaler.scale;

  const categoryVec = kmeansModel.categories.map((cat) =>
    cat === category ? 1 : 0
  );
  const vector = [zPrice, zDist, ...categoryVec];

  let bestClusterId = 0;
  let minDistance = Infinity;

  kmeansModel.centroids.forEach((centroid, index) => {
    let sumSq = 0;
    for (let i = 0; i < vector.length; i += 1) {
      const diff = vector[i] - centroid[i];
      sumSq += diff * diff;
    }
    const euclideanDist = Math.sqrt(sumSq);
    if (euclideanDist < minDistance) {
      minDistance = euclideanDist;
      bestClusterId = index;
    }
  });

  return {
    clusterId: bestClusterId,
    distance: minDistance,
    profile: kmeansModel.cluster_profiles[String(bestClusterId)] || null,
    vector,
  };
}

function matchesPriceRange(price, rangeKey) {
  switch (rangeKey) {
    case 'free':
      return price === 0;
    case 'under10k':
      return price > 0 && price < 10000;
    case '10k_25k':
      return price >= 10000 && price <= 25000;
    case '25k_50k':
      return price > 25000 && price <= 50000;
    case 'over50k':
      return price > 50000;
    default:
      return true;
  }
}

/**
 * Memfilter daftar destinasi berdasarkan preferensi lengkap (multi-pilih kota,
 * multi-pilih kategori, total budget dibagi jumlah orang, rentang harga per orang,
 * preferensi jarak, dan rating minimal) lalu mengurutkan berdasarkan rating tertinggi.
 * @param {Array<object>} destinations
 * @param {object} filters
 * @returns {Array<object>}
 */
export function filterDestinations(destinations, filters = {}) {
  const {
    cities = [],
    categories = [],
    totalBudget = '',
    groupSize = 1,
    priceRanges = [],
    distancePref = 'all',
    minRating = 'all',
  } = filters;

  const parsedBudget = Number(totalBudget);
  const safeGroupSize = Math.max(1, Number(groupSize) || 1);
  const hasBudgetCap = totalBudget !== '' && totalBudget !== null && !Number.isNaN(parsedBudget) && parsedBudget > 0;
  const maxPerPerson = hasBudgetCap ? Math.floor(parsedBudget / safeGroupSize) : Infinity;

  return destinations
    .filter((item) => {
      if (Array.isArray(cities) && cities.length > 0 && !cities.includes(item.city)) {
        return false;
      }

      if (
        Array.isArray(categories) &&
        categories.length > 0 &&
        !categories.includes(item.category)
      ) {
        return false;
      }

      if (hasBudgetCap && item.price > maxPerPerson) {
        return false;
      }

      if (Array.isArray(priceRanges) && priceRanges.length > 0) {
        const matchesAnyRange = priceRanges.some((key) =>
          matchesPriceRange(item.price, key)
        );
        if (!matchesAnyRange) return false;
      }

      if (distancePref === 'near' && item.distance_km >= 5) return false;
      if (
        distancePref === 'medium' &&
        (item.distance_km < 5 || item.distance_km > 15)
      ) {
        return false;
      }
      if (distancePref === 'far' && item.distance_km <= 15) return false;

      if (minRating !== 'all') {
        const ratingNum = Number(minRating);
        if (!Number.isNaN(ratingNum) && item.rating < ratingNum) return false;
      }

      return true;
    })
    .sort((a, b) => b.rating - a.rating);
}

/**
 * Menampilkan label kategori yang ramah pengguna di UI
 * ("Bahari" -> "Pantai") tanpa mengubah nilai data aslinya.
 * @param {string} category
 * @returns {string}
 */
export function formatCategoryLabel(category) {
  if (category === 'Bahari') return 'Pantai';
  return category || '';
}

export { kmeansModel };
