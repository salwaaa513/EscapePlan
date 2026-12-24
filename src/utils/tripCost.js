// Perhitungan biaya trip, dipakai Rencana Trip dan penyusun paket
import { calculateHaversineKm } from './mlEngine';

// Perpindahan antar kota: jarak garis lurus x faktor jalan, tarif umum per orang per km (kereta/travel)
const ROAD_FACTOR = 1.4;
const INTERCITY_PUBLIC_PER_KM = 800;
const INTERCITY_PUBLIC_MIN = 50000;

export function computeTripCost(destinations, dayAssignments, simulation) {
  const groupSize = Math.max(1, Number(simulation.group_size) || 1);
  const mode = simulation.transport_mode || 'motor';
  const foodPerPersonPerDay = Math.max(
    0,
    Number(simulation.food_per_person_per_day ?? 25000) || 0
  );
  const spotCount = destinations.length;

  if (spotCount === 0) {
    return {
      spotCount: 0,
      groupSize,
      activeDayCount: 0,
      effectiveDist: 0,
      intercityKm: 0,
      intercityEstimate: 0,
      hasCityChange: false,
      hasMixedCitiesInDay: false,
      ticketPerPerson: 0,
      ticketTotal: 0,
      transportEstimate: 0,
      parkingEstimate: 0,
      foodEstimate: 0,
      foodPerPersonPerDay,
      grandTotal: 0,
      perPersonSplit: 0,
      vehicleCount: mode === 'motor' ? Math.ceil(groupSize / 2) : mode === 'mobil' ? Math.ceil(groupSize / 4) : groupSize,
      vehicleLabel:
        mode === 'motor'
          ? `${Math.ceil(groupSize / 2)} motor`
          : mode === 'mobil'
            ? `${Math.ceil(groupSize / 4)} mobil`
            : 'per orang',
    };
  }

  const ticketPerPerson = destinations.reduce(
    (sum, item) => sum + (Number(item.price) || 0),
    0
  );
  const ticketTotal = ticketPerPerson * groupSize;

  // Kelompokkan destinasi per hari untuk menghitung jarak efektif dalam kota yang sama
  const byDay = new Map();
  destinations.forEach((dest) => {
    const day = dest.tripDay || dayAssignments?.[dest.id] || 1;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(dest);
  });

  let effectiveDist = 0;
  let hasMixedCitiesInDay = false;

  byDay.forEach((dayDests) => {
    const uniqueCities = new Set(dayDests.map((d) => d.city).filter(Boolean));
    if (uniqueCities.size > 1) {
      hasMixedCitiesInDay = true;
    }
    if (dayDests.length === 1) {
      effectiveDist += Number(dayDests[0]?.distance_km) || 0;
    } else {
      for (let i = 1; i < dayDests.length; i += 1) {
        const prev = dayDests[i - 1];
        const curr = dayDests[i];
        if (prev.city === curr.city) {
          effectiveDist += calculateHaversineKm(prev.lat, prev.lng, curr.lat, curr.lng);
        }
      }
    }
  });

  // Urutan kunjungan: hari 1, 2, dst. Tiap pindah kota dihitung jarak antar kota
  const ordered = [...byDay.keys()].sort((a, b) => a - b).flatMap((d) => byDay.get(d));
  let intercityKm = 0;
  let cityChanges = 0;
  for (let i = 1; i < ordered.length; i += 1) {
    const prev = ordered[i - 1];
    const curr = ordered[i];
    if (prev.city && curr.city && prev.city !== curr.city) {
      cityChanges += 1;
      intercityKm +=
        calculateHaversineKm(prev.lat, prev.lng, curr.lat, curr.lng) * ROAD_FACTOR;
    }
  }

  const activeDayCount = Math.max(1, byDay.size);
  const motorUnits = Math.ceil(groupSize / 2);
  const mobilUnits = Math.ceil(groupSize / 4);

  let transportEstimate = 0;
  let parkingEstimate = 0;
  let vehicleCount = groupSize;
  let vehicleLabel = 'per orang';

  if (mode === 'motor') {
    transportEstimate = motorUnits * Math.max(10000, Math.round(effectiveDist * 350));
    parkingEstimate = motorUnits * 3000 * spotCount;
    vehicleCount = motorUnits;
    vehicleLabel = `${motorUnits} motor`;
  } else if (mode === 'mobil') {
    transportEstimate = mobilUnits * Math.max(20000, Math.round(effectiveDist * 1300));
    parkingEstimate = mobilUnits * 7000 * spotCount;
    vehicleCount = mobilUnits;
    vehicleLabel = `${mobilUnits} mobil`;
  } else {
    transportEstimate = spotCount * 10000 * groupSize;
    parkingEstimate = 0;
    vehicleCount = groupSize;
    vehicleLabel = 'per orang';
  }

  let intercityEstimate = 0;
  if (cityChanges > 0) {
    if (mode === 'motor') {
      intercityEstimate = motorUnits * Math.round(intercityKm * 350);
    } else if (mode === 'mobil') {
      intercityEstimate = mobilUnits * Math.round(intercityKm * 1300);
    } else {
      const perPerson = Math.max(
        INTERCITY_PUBLIC_MIN * cityChanges,
        Math.round(intercityKm * INTERCITY_PUBLIC_PER_KM)
      );
      intercityEstimate = perPerson * groupSize;
    }
    transportEstimate += intercityEstimate;
  }

  const foodEstimate = foodPerPersonPerDay * groupSize * activeDayCount;
  const grandTotal = ticketTotal + transportEstimate + parkingEstimate + foodEstimate;
  const perPersonSplit = Math.round(grandTotal / groupSize);

  return {
    spotCount,
    groupSize,
    activeDayCount,
    effectiveDist,
    intercityKm,
    intercityEstimate,
    hasCityChange: cityChanges > 0,
    hasMixedCitiesInDay,
    ticketPerPerson,
    ticketTotal,
    transportEstimate,
    parkingEstimate,
    foodEstimate,
    foodPerPersonPerDay,
    grandTotal,
    perPersonSplit,
    vehicleCount,
    vehicleLabel,
  };
}
