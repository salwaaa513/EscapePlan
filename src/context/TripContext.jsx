import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  calculateHaversineKm,
  filterDestinations,
  getRepresentativeDistance,
  predictCluster,
} from '../utils/mlEngine';
import { buildDiversePackage, fitPackageToBudget } from '../utils/destinationCuration';
import { computeTripCost } from '../utils/tripCost';

const DEFAULT_FILTERS = {
  cities: [],
  categories: [],
  totalBudget: '',
  groupSize: 1,
  priceRanges: [],
  distancePref: 'all',
  minRating: 'all',
};

const DEFAULT_SIMULATION = {
  enabled: false,
  transport_mode: 'motor',
  transport_rate_per_km: 2000,
  food_and_parking: 30000,
  food_per_person_per_day: 25000,
  group_size: 1,
};

const PACKAGE_LABELS = {
  kantong_aman: 'Kantong Aman',
  liburan_seimbang: 'Liburan Seimbang',
  eksplorasi_penuh: 'Eksplorasi Penuh',
};

const STORAGE_KEY = 'escapeplan_state_v1';

let keySeq = 0;
const newKey = () => `t${Date.now().toString(36)}${(keySeq += 1)}`;

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const savedFilters = parsed.last_filters || {};
      const simGroup = Math.max(
        1,
        Number(parsed.simulation?.group_size ?? savedFilters.groupSize ?? 1) || 1
      );
      const rawDayCount = Math.max(1, Number(parsed.day_count) || 1);
      const rawDayAssignments =
        parsed.day_assignments && typeof parsed.day_assignments === 'object'
          ? parsed.day_assignments
          : {};
      // Rencana disimpan per item (satu tempat boleh muncul di beberapa hari)
      let tripItemsInit = Array.isArray(parsed.trip_items)
        ? parsed.trip_items.filter((x) => x && x.id != null && x.day)
        : null;
      if (!tripItemsInit) {
        const oldIds = Array.isArray(parsed.selected_trip_ids) ? parsed.selected_trip_ids : [];
        tripItemsInit = oldIds.map((id) => ({
          key: newKey(),
          id,
          day: Math.max(1, Number(rawDayAssignments[id]) || 1),
        }));
      }
      return {
        trip_items: tripItemsInit,
        day_count: rawDayCount,
        simulation: {
          ...DEFAULT_SIMULATION,
          ...(parsed.simulation || {}),
          group_size: simGroup,
        },
        last_filters: {
          ...DEFAULT_FILTERS,
          ...savedFilters,
          groupSize: simGroup,
          cities: Array.isArray(savedFilters.cities) ? savedFilters.cities : [],
          categories: Array.isArray(savedFilters.categories)
            ? savedFilters.categories
            : [],
          priceRanges: Array.isArray(savedFilters.priceRanges)
            ? savedFilters.priceRanges
            : [],
        },
      };
    }
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
  return {
    trip_items: [],
    day_count: 1,
    simulation: DEFAULT_SIMULATION,
    last_filters: DEFAULT_FILTERS,
  };
}

function normalizeDestinationRecord(item) {
  const clusterVal =
    typeof item.cluster === 'number'
      ? item.cluster
      : Number(item.cluster_id ?? 0);
  const priceVal = Math.max(0, Number(item.price) || 0);
  return {
    ...item,
    price: priceVal,
    rating: Number(item.rating) || 0,
    lat: Number(item.lat),
    lng: Number(item.lng),
    distance_km: Number(item.distance_km) || 0,
    cluster: clusterVal,
    cluster_id: clusterVal,
    is_free: priceVal === 0,
    description: String(item.description || '')
      .replace(/\\r\\n/g, '\n')
      .replace(/\\n/g, '\n')
      .trim(),
    image: item.image ?? null,
    image_url: item.image_url ?? null,
  };
}

function computePrediction(filtersObj, matchedList) {
  const sample = matchedList[0];
  const parsedBudget = Number(filtersObj.totalBudget);
  const safeGroup = Math.max(1, Number(filtersObj.groupSize) || 1);
  const price =
    filtersObj.totalBudget !== '' &&
    !Number.isNaN(parsedBudget) &&
    parsedBudget > 0
      ? Math.floor(parsedBudget / safeGroup)
      : sample?.price ?? 10000;
  const distanceKm =
    filtersObj.distancePref !== 'all'
      ? getRepresentativeDistance(filtersObj.distancePref)
      : sample?.distance_km ?? 10;
  const category =
    Array.isArray(filtersObj.categories) && filtersObj.categories.length > 0
      ? filtersObj.categories[0]
      : sample?.category ?? 'Cagar Alam';

  return predictCluster(price, distanceKm, category);
}

const TripContext = createContext(null);

export function TripProvider({ children }) {
  const [initialState] = useState(loadInitialState);
  const [activePage, setActivePage] = useState('beranda');
  const [destinations, setDestinations] = useState([]);
  const [isLoadingDestinations, setIsLoadingDestinations] = useState(true);
  const [draftFilters, setDraftFilters] = useState(initialState.last_filters);
  const [filters, setFilters] = useState(initialState.last_filters);
  const [tripItems, setTripItems] = useState(initialState.trip_items || []);
  const [dayCount, setDayCount] = useState(initialState.day_count || 1);
  const tripIds = useMemo(() => tripItems.map((i) => i.id), [tripItems]);
  const [simulation, setSimulation] = useState(initialState.simulation);
  const [hasSearched, setHasSearched] = useState(false);
  const [isMascotModalOpen, setIsMascotModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [activeCityPage, setActiveCityPage] = useState(null);
  const [featuredDestForCity, setFeaturedDestForCity] = useState(null);
  const [initialCityFilters, setInitialCityFilters] = useState(null);
  const [drawerDestination, setDrawerDestination] = useState(null);
  const [selectedPackage, setSelectedPackage] = useState('rakit_sendiri');
  const isDrawerOpen = Boolean(drawerDestination);

  // Muat seluruh 437 destinasi dari /data/destinations.json
  useEffect(() => {
    let active = true;
    fetch('/data/destinations.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        setDestinations(data.map(normalizeDestinationRecord));
      })
      .catch(() => {
        if (active) setDestinations([]);
      })
      .finally(() => {
        if (active) setIsLoadingDestinations(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Persistensi state itinerary, jumlah orang & filter ke localStorage
  useEffect(() => {
    try {
      const payload = {
        trip_items: tripItems,
        day_count: dayCount,
        simulation,
        last_filters: filters,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi
    }
  }, [tripItems, dayCount, simulation, filters]);

  const navigateTo = useCallback((page) => {
    setActiveCityPage(null);
    setFeaturedDestForCity(null);
    setInitialCityFilters(null);
    setDrawerDestination(null);
    setActivePage(page);
    window.scrollTo(0, 0);
  }, []);

  // Kota tujuan yang terakhir dipilih pengguna (dipakai Rekomendasi Paket)
  const [preferredCity, setPreferredCityState] = useState(() => {
    try {
      return localStorage.getItem('escapeplan_pref_city') || '';
    } catch {
      return '';
    }
  });
  const setPreferredCity = useCallback((city) => {
    if (!city) return;
    setPreferredCityState(city);
    try {
      localStorage.setItem('escapeplan_pref_city', city);
    } catch {
      /* abaikan */
    }
  }, []);

  const openCityPage = useCallback(
    (cityName, featuredDest = null, initialFilters = null) => {
      setPreferredCity(cityName);
      if (initialFilters && initialFilters.totalBudget !== undefined) {
        const patch = {
          totalBudget: initialFilters.totalBudget,
          ...(initialFilters.groupSize ? { groupSize: initialFilters.groupSize } : {}),
        };
        setDraftFilters((prev) => ({ ...prev, ...patch }));
        setFilters((prev) => ({ ...prev, ...patch }));
      }
      setDrawerDestination(null);
      setActiveCityPage(cityName);
      setFeaturedDestForCity(featuredDest);
      setInitialCityFilters(initialFilters);
      window.scrollTo(0, 0);
    },
    [setPreferredCity]
  );

  const closeCityPage = useCallback(() => {
    setActiveCityPage(null);
    setFeaturedDestForCity(null);
    setInitialCityFilters(null);
    window.scrollTo(0, 0);
  }, []);

  const openDrawer = useCallback((dest) => {
    if (!dest) return;
    setDrawerDestination(dest);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerDestination(null);
  }, []);

  const liveMatches = useMemo(
    () => filterDestinations(destinations, draftFilters),
    [destinations, draftFilters]
  );

  const livePrediction = useMemo(
    () => computePrediction(draftFilters, liveMatches),
    [draftFilters, liveMatches]
  );

  const filteredDestinations = useMemo(
    () => filterDestinations(destinations, filters),
    [destinations, filters]
  );

  const predictedCluster = useMemo(
    () => computePrediction(filters, filteredDestinations),
    [filters, filteredDestinations]
  );

  const selectedDestinations = useMemo(() => {
    const byId = new Map(destinations.map((d) => [d.id, d]));
    return tripItems
      .map((it) => {
        const dest = byId.get(it.id);
        return dest ? { ...dest, tripKey: it.key, tripDay: Math.min(it.day, dayCount) } : null;
      })
      .filter(Boolean);
  }, [destinations, tripItems, dayCount]);

  const costSummary = useMemo(
    () => computeTripCost(selectedDestinations, {}, simulation),
    [selectedDestinations, simulation]
  );

  const handleChangeDraft = useCallback((nextDraft) => {
    setDraftFilters(nextDraft);
    const nextGroup = Math.max(1, Number(nextDraft.groupSize) || 1);
    setSimulation((prev) =>
      prev.group_size === nextGroup ? prev : { ...prev, group_size: nextGroup }
    );
  }, []);

  const handleUpdateSimulation = useCallback((nextSim) => {
    const nextGroup = Math.max(1, Number(nextSim.group_size) || 1);
    setSimulation({ ...nextSim, group_size: nextGroup });
    setDraftFilters((prev) =>
      prev.groupSize === nextGroup ? prev : { ...prev, groupSize: nextGroup }
    );
    setFilters((prev) =>
      prev.groupSize === nextGroup ? prev : { ...prev, groupSize: nextGroup }
    );
  }, []);

  const handleApplySearch = useCallback(
    (overrideFilters) => {
      const targetFilters = overrideFilters || draftFilters;
      if (targetFilters.cities?.[0]) setPreferredCity(targetFilters.cities[0]);
      setHasSearched(true);
      setDraftFilters(targetFilters);
      setFilters(targetFilters);
      const nextGroup = Math.max(1, Number(targetFilters.groupSize) || 1);
      setSimulation((prev) =>
        prev.group_size === nextGroup ? prev : { ...prev, group_size: nextGroup }
      );
      navigateTo('jelajah');
    },
    [draftFilters, navigateTo, setPreferredCity]
  );

  const handleExploreCity = useCallback(
    (cityName, featuredDest = null) => {
      if (cityName) {
        openCityPage(cityName, featuredDest);
        return;
      }
      const nextFilters = {
        ...DEFAULT_FILTERS,
        groupSize: Math.max(1, Number(simulation.group_size) || 1),
        cities: [],
      };
      setDraftFilters(nextFilters);
      setFilters(nextFilters);
      setHasSearched(true);
      navigateTo('jelajah');
    },
    [simulation.group_size, openCityPage, navigateTo]
  );

  const [pendingPackage, setPendingPackage] = useState(null);
  const lastPackageIds = useRef({});
  // Pilihan asli pengguna per hari sebelum paket diterapkan (untuk kembali ke Rakit Sendiri)
  const manualSnapshots = useRef({});
  const [dayPackages, setDayPackages] = useState({});
  const [dayCities, setDayCities] = useState({});
  const [packageNotice, setPackageNotice] = useState(null);
  const [costView, setCostView] = useState('tiket');
  // Hari tujuan saat pengguna menambah destinasi dari halaman Jelajah (null = Hari 1)
  const [addTargetDay, setAddTargetDay] = useState(null);

  const setDayCity = useCallback((day, city) => {
    if (!city) return;
    setDayCities((prev) => ({ ...prev, [day]: city }));
  }, []);

  // Perubahan manual membuat hari itu kembali berstatus Rakit Sendiri
  const markManual = useCallback((days) => {
    setDayPackages((prev) => {
      const next = { ...prev };
      days.forEach((d) => {
        next[d] = 'rakit_sendiri';
      });
      return next;
    });
    setPackageNotice(null);
  }, []);

  const commitPackage = useCallback(
    ({ pkgId, day, ids, city, nextFilters, navigate, notice }, mode) => {
      const wasManual = (dayPackages[day] || 'rakit_sendiri') === 'rakit_sendiri';
      if (pkgId !== 'rakit_sendiri' && wasManual) {
        manualSnapshots.current[day] = tripItems.filter((i) => i.day === day).map((i) => i.id);
      }
      setSelectedPackage(pkgId);
      setDayPackages((prev) => ({ ...prev, [day]: pkgId }));
      setPackageNotice(notice && mode !== 'merge' ? { ...notice, day } : null);
      const toItems = (list) => list.map((id) => ({ key: newKey(), id, day }));
      if (pkgId === 'rakit_sendiri') {
        const snap = manualSnapshots.current[day];
        if (snap) {
          setTripItems((prev) => [...prev.filter((i) => i.day !== day), ...toItems(snap)]);
          delete manualSnapshots.current[day];
          lastPackageIds.current[day] = '';
        }
      } else if (ids.length > 0) {
        if (mode === 'merge') {
          setTripItems((prev) => [
            ...prev,
            ...toItems(ids.filter((id) => !prev.some((i) => i.day === day && i.id === id))),
          ]);
          lastPackageIds.current[day] = '';
        } else {
          setTripItems((prev) => [...prev.filter((i) => i.day !== day), ...toItems(ids)]);
          lastPackageIds.current[day] = [...ids].sort().join(',');
        }
      }
      if (city) setDayCities((prev) => ({ ...prev, [day]: city }));
      setDraftFilters(nextFilters);
      setFilters(nextFilters);
      setHasSearched(true);
      if (navigate) navigateTo(pkgId === 'rakit_sendiri' ? 'jelajah' : 'rencana');
    },
    [navigateTo, dayPackages, tripItems]
  );

  // Mengembalikan false bila masih menunggu konfirmasi pengguna
  const applyQuickPackage = useCallback(
    (pkgId, { targetCity = null, navigate = true, variantSeed = 0, day = 1 } = {}) => {
      const groupSize = Math.max(1, Number(simulation.group_size) || 1);
      const dayNum = Math.min(Math.max(1, Number(day) || 1), dayCount);
      const dayDests = selectedDestinations.filter((d) => d.tripDay === dayNum);
      // Kota mengikuti pilihan pengguna: pilihan di maskot, lalu kota hari itu, lalu kota pencarian
      const cityToUse =
        targetCity ||
        dayCities[dayNum] ||
        preferredCity ||
        filters.cities?.[0] ||
        dayDests[0]?.city ||
        destinations[0]?.city ||
        'Bandung';
      const nextFilters = {
        ...DEFAULT_FILTERS,
        groupSize,
        totalBudget: filters.totalBudget,
        cities: filters.cities?.includes(cityToUse) ? filters.cities : [cityToUse],
      };
      let picks =
        pkgId === 'rakit_sendiri'
          ? []
          : buildDiversePackage(destinations, cityToUse, pkgId, variantSeed);
      let notice = null;
      const budget = Number(filters.totalBudget) || 0;
      if (budget > 0 && picks.length > 0) {
        // Budget milik seluruh trip: tiket hari lain ikut dihitung
        const otherTotal = computeTripCost(
          selectedDestinations.filter((d) => d.tripDay !== dayNum),
          {},
          simulation
        ).ticketTotal;
        const fits = (list) =>
          computeTripCost(list, {}, simulation).ticketTotal + otherTotal <= budget;
        const wanted = picks.length;
        picks = fitPackageToBudget(picks, destinations.filter((d) => d.city === cityToUse), fits);
        if (picks.length === 0) {
          setIsMascotModalOpen(false);
          setPackageNotice({
            over: true,
            day: dayNum,
            text: `Budget ini belum cukup untuk paket di ${cityToUse}. Tambah budget dulu, ya.`,
          });
          if (navigate) navigateTo('rencana');
          return false;
        }
        const cap = Math.floor(budget / groupSize).toLocaleString('id-ID');
        notice =
          picks.length < wanted
            ? { over: true, text: `Budget ini cukup untuk ${picks.length} tempat. Tambah budget atau pilih Kantong Aman.` }
            : { over: false, text: `${PACKAGE_LABELS[pkgId]} untuk ${cityToUse}, disusun agar tiket seluruh trip per orang tidak lewat Rp${cap}.` };
      } else if (picks.length > 0) {
        notice = { over: false, text: `${PACKAGE_LABELS[pkgId]} disusun untuk ${cityToUse}.` };
      }
      setPreferredCity(cityToUse);
      // Urutkan rute: dari tempat pertama, lanjut ke yang terdekat
      let ordered = picks;
      if (picks.length > 2) {
        const rest = [...picks];
        ordered = [rest.shift()];
        while (rest.length) {
          const last = ordered[ordered.length - 1];
          let bi = 0;
          let bd = Infinity;
          rest.forEach((d, i) => {
            const dist = calculateHaversineKm(last.lat, last.lng, d.lat, d.lng);
            if (dist < bd) {
              bd = dist;
              bi = i;
            }
          });
          ordered.push(rest.splice(bi, 1)[0]);
        }
      }
      const ids = ordered.map((d) => d.id);
      const request = { pkgId, day: dayNum, ids, city: cityToUse, nextFilters, navigate, notice };

      setIsMascotModalOpen(false);
      const current = dayDests.map((d) => d.id).sort().join(',');
      if (ids.length > 0 && current && current !== (lastPackageIds.current[dayNum] || '')) {
        setPendingPackage({ ...request, label: PACKAGE_LABELS[pkgId] });
        return false;
      }
      commitPackage(request, 'replace');
      return true;
    },
    [
      destinations,
      selectedDestinations,
      simulation,
      filters.totalBudget,
      filters.cities,
      preferredCity,
      dayCities,
      dayCount,
      setPreferredCity,
      commitPackage,
      navigateTo,
    ]
  );

  const resolvePendingPackage = useCallback(
    (mode) => {
      if (pendingPackage && mode !== 'cancel') commitPackage(pendingPackage, mode);
      setPendingPackage(null);
    },
    [pendingPackage, commitPackage]
  );

  const handleResetFilters = useCallback(() => {
    setHasSearched(false);
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    setSimulation((prev) => ({
      ...prev,
      group_size: DEFAULT_FILTERS.groupSize,
    }));
  }, []);

  const handleToggleTrip = useCallback(
    (dest) => {
      const target = addTargetDay ? Math.min(addTargetDay, dayCount) : 0;
      setTripItems((prev) => {
        if (target) {
          const has = prev.some((i) => i.id === dest.id && i.day === target);
          return has
            ? prev.filter((i) => !(i.id === dest.id && i.day === target))
            : [...prev, { key: newKey(), id: dest.id, day: target }];
        }
        const has = prev.some((i) => i.id === dest.id);
        return has
          ? prev.filter((i) => i.id !== dest.id)
          : [...prev, { key: newKey(), id: dest.id, day: 1 }];
      });
      markManual(target ? [target] : Array.from({ length: dayCount }, (_, i) => i + 1));
    },
    [addTargetDay, dayCount, markManual]
  );

  // Sudah ada di rencana? Bila sedang menambah ke hari tertentu, hanya hari itu yang dilihat
  const isInTrip = useCallback(
    (destId) => {
      const target = addTargetDay ? Math.min(addTargetDay, dayCount) : 0;
      return tripItems.some((i) => i.id === destId && (!target || i.day === target));
    },
    [tripItems, addTargetDay, dayCount]
  );

  const handleRemoveTrip = useCallback(
    (key) => {
      const item = tripItems.find((i) => i.key === key);
      setTripItems((prev) => prev.filter((i) => i.key !== key));
      if (item) markManual([item.day]);
    },
    [tripItems, markManual]
  );

  const handleClearTrip = useCallback(() => {
    setTripItems([]);
    setDayCount(1);
    setDayPackages({});
    setDayCities({});
    lastPackageIds.current = {};
    manualSnapshots.current = {};
    setPackageNotice(null);
  }, []);

  const addTripDay = useCallback(() => {
    setDayCount((prev) => Math.min(14, prev + 1));
  }, []);

  const removeTripDay = useCallback(
    (dayNum) => {
      if (dayCount <= 1) return;
      const mergedInto = Math.max(1, dayNum - 1);
      setTripItems((prev) =>
        prev.map((i) => ({
          ...i,
          day: i.day === dayNum ? mergedInto : i.day > dayNum ? i.day - 1 : i.day,
        }))
      );
      const shift = (map) => {
        const next = {};
        Object.entries(map).forEach(([d, v]) => {
          const k = Number(d);
          if (k === dayNum) return;
          next[k > dayNum ? k - 1 : k] = v;
        });
        return next;
      };
      setDayPackages((prev) => ({ ...shift(prev), [dayNum > 1 ? mergedInto : 1]: 'rakit_sendiri' }));
      setDayCities((prev) => shift(prev));
      lastPackageIds.current = {};
      manualSnapshots.current = {};
      setDayCount(dayCount - 1);
    },
    [dayCount]
  );

  const assignDestinationDay = useCallback(
    (key, dayNum) => {
      const safeDay = Math.max(1, Number(dayNum) || 1);
      const item = tripItems.find((i) => i.key === key);
      if (!item || item.day === safeDay) return;
      setTripItems((prev) => {
        const duplicate = prev.some((i) => i.key !== key && i.id === item.id && i.day === safeDay);
        if (duplicate) return prev.filter((i) => i.key !== key);
        return prev.map((i) => (i.key === key ? { ...i, day: safeDay } : i));
      });
      markManual([item.day, safeDay]);
    },
    [tripItems, markManual]
  );

  const reorderTripIds = useCallback((orderedKeys) => {
    if (!Array.isArray(orderedKeys)) return;
    setTripItems((prev) => {
      const byKey = new Map(prev.map((i) => [i.key, i]));
      const first = orderedKeys.map((k) => byKey.get(k)).filter(Boolean);
      const rest = prev.filter((i) => !orderedKeys.includes(i.key));
      return [...first, ...rest];
    });
  }, []);

  const applyFiltersAndExplore = useCallback(
    (partialFilters) => {
      const nextFilters = {
        ...DEFAULT_FILTERS,
        groupSize: Math.max(1, Number(simulation.group_size) || 1),
        ...partialFilters,
      };
      setHasSearched(true);
      setDraftFilters(nextFilters);
      setFilters(nextFilters);
      navigateTo('jelajah');
    },
    [simulation.group_size, navigateTo]
  );

  const isTripBarActive = tripIds.length > 0 && activePage !== 'rencana';

  const value = useMemo(
    () => ({
      activePage,
      navigateTo,
      activeCityPage,
      featuredDestForCity,
      initialCityFilters,
      openCityPage,
      closeCityPage,
      drawerDestination,
      openDrawer,
      closeDrawer,
      destinations,
      isLoadingDestinations,
      draftFilters,
      filters,
      hasSearched,
      liveMatches,
      livePrediction,
      filteredDestinations,
      predictedCluster,
      tripIds,
      dayCount,
      isInTrip,
      dayPackages,
      dayCities,
      setDayCity,
      selectedDestinations,
      simulation,
      costSummary,
      isMascotModalOpen,
      setIsMascotModalOpen,
      isReceiptModalOpen,
      setIsReceiptModalOpen,
      isDrawerOpen,
      isTripBarActive,
      selectedPackage,
      setSelectedPackage,
      applyQuickPackage,
      addTargetDay,
      setAddTargetDay,
      preferredCity,
      pendingPackage,
      resolvePendingPackage,
      packageNotice,
      costView,
      setCostView,
      applyFiltersAndExplore,
      handleExploreCity,
      handleChangeDraft,
      handleUpdateSimulation,
      handleApplySearch,
      handleResetFilters,
      handleToggleTrip,
      handleRemoveTrip,
      handleClearTrip,
      addTripDay,
      removeTripDay,
      assignDestinationDay,
      reorderTripIds,
    }),
    [
      activePage,
      navigateTo,
      activeCityPage,
      featuredDestForCity,
      initialCityFilters,
      openCityPage,
      closeCityPage,
      drawerDestination,
      openDrawer,
      closeDrawer,
      destinations,
      isLoadingDestinations,
      draftFilters,
      filters,
      hasSearched,
      liveMatches,
      livePrediction,
      filteredDestinations,
      predictedCluster,
      tripIds,
      dayCount,
      isInTrip,
      dayPackages,
      dayCities,
      setDayCity,
      selectedDestinations,
      simulation,
      costSummary,
      isMascotModalOpen,
      isReceiptModalOpen,
      isDrawerOpen,
      isTripBarActive,
      selectedPackage,
      applyQuickPackage,
      addTargetDay,
      setAddTargetDay,
      preferredCity,
      pendingPackage,
      resolvePendingPackage,
      packageNotice,
      costView,
      setCostView,
      applyFiltersAndExplore,
      handleExploreCity,
      handleChangeDraft,
      handleUpdateSimulation,
      handleApplySearch,
      handleResetFilters,
      handleToggleTrip,
      handleRemoveTrip,
      handleClearTrip,
      addTripDay,
      removeTripDay,
      assignDestinationDay,
      reorderTripIds,
    ]
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) {
    throw new Error('useTrip must be used within TripProvider');
  }
  return ctx;
}
