import { Component, useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Star,
  Navigation,
  Plus,
  Check,
  Map as MapIcon,
  Globe as GlobeIcon,
  SlidersHorizontal,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  ArrowUpDown,
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { formatCategoryLabel } from '../utils/mlEngine';
import { sortAndBalanceDestinations } from '../utils/destinationCuration';
import {
  DISTANCE_OPTIONS,
  budgetCap,
  formatRupiah,
  matchesDistance,
  matchesPrice,
  priceOptions,
} from '../utils/priceFilter';
import { matchReason } from '../utils/segments';
import {
  getCuratedDestinationPhoto,
  isValidPhotoUrl,
  upgradeWikimediaWidth,
} from '../data/curatedPhotos';
import DestinationPhoto from './DestinationPhoto';

const PAGE_SIZE = 12;
const MAX_MAP_MARKERS = 60;
const SLIDER_MAX = 250000;

const CITIES = ['Bandung', 'Yogyakarta', 'Jakarta', 'Semarang', 'Surabaya'];

const CITY_COORDS = {
  Jakarta: { lat: -6.2, lng: 106.84 },
  Bandung: { lat: -6.91, lng: 107.61 },
  Yogyakarta: { lat: -7.79, lng: 110.36 },
  Semarang: { lat: -6.99, lng: 110.42 },
  Surabaya: { lat: -7.25, lng: 112.75 },
};

const MOOD_PILLS = [
  { id: 'all', label: 'Semua' },
  { id: 'alam', label: 'Alam' },
  { id: 'budaya', label: 'Budaya' },
  { id: 'pantai', label: 'Pantai' },
  { id: 'kuliner', label: 'Kuliner' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'ibadah', label: 'Ibadah' },
];

const SORT_OPTIONS = [
  { id: 'rating', label: 'Rating Tertinggi' },
  { id: 'cheapest', label: 'Harga Termurah' },
  { id: 'nearest', label: 'Jarak Terdekat' },
];

const JAVA_VIEW = { lat: -7.1, lng: 109.8, altitude: 0.5 };

function formatPriceShort(price) {
  if (!price || price === 0) return 'Gratis';
  return `Rp${Number(price).toLocaleString('id-ID')}`;
}

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const SAGE_CATEGORIES = new Set(['Cagar Alam', 'Bahari', 'Tempat Ibadah']);

function buildEditorialMarkerSvgDataUri(category) {
  const isSage = SAGE_CATEGORIES.has(category);
  const bg = isSage ? '#E3EFEA' : '#FDEEE4';
  const stroke = isSage ? '#0F5C5C' : '#C95B6B';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" fill="${bg}"/>
    <circle cx="52" cy="14" r="18" fill="none" stroke="${stroke}" stroke-opacity="0.28" stroke-width="1.2"/>
    <circle cx="12" cy="54" r="16" fill="none" stroke="${stroke}" stroke-opacity="0.28" stroke-width="1.2"/>
    <path d="M0 36 C16 26, 32 46, 48 34 C56 28, 60 32, 64 30" fill="none" stroke="${stroke}" stroke-opacity="0.3" stroke-width="1.2"/>
    <circle cx="32" cy="32" r="10" fill="none" stroke="${stroke}" stroke-width="2"/>
    <path d="M36 28 L30 30 L28 36 L34 34 Z" fill="${stroke}"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function resolveMarkerPhoto(dest) {
  const curated = getCuratedDestinationPhoto(dest.name);
  if (curated && isValidPhotoUrl(curated)) {
    return upgradeWikimediaWidth(curated, 960);
  }
  if (dest.image_url && isValidPhotoUrl(dest.image_url)) {
    return upgradeWikimediaWidth(dest.image_url, 960);
  }
  return buildEditorialMarkerSvgDataUri(dest.category);
}

function matchesMoodPill(dest, pillId) {
  if (pillId === 'all') return true;
  if (pillId === 'alam') return dest.category === 'Cagar Alam';
  if (pillId === 'budaya') return dest.category === 'Budaya';
  if (pillId === 'pantai') return dest.category === 'Bahari';
  if (pillId === 'belanja') return dest.category === 'Pusat Perbelanjaan';
  if (pillId === 'ibadah') return dest.category === 'Tempat Ibadah';
  if (pillId === 'kuliner') {
    const text = `${dest.name} ${dest.description}`.toLowerCase();
    return (
      dest.category === 'Pusat Perbelanjaan' ||
      text.includes('kuliner') ||
      text.includes('makan') ||
      text.includes('kafe') ||
      text.includes('pasar')
    );
  }
  return true;
}

function categoryArrayToPill(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return 'all';
  const first = categories[0];
  if (first === 'Cagar Alam') return 'alam';
  if (first === 'Budaya') return 'budaya';
  if (first === 'Bahari') return 'pantai';
  if (first === 'Pusat Perbelanjaan') return 'belanja';
  if (first === 'Tempat Ibadah') return 'ibadah';
  return 'all';
}

function pillToCategoryArray(pillId) {
  switch (pillId) {
    case 'alam':
      return ['Cagar Alam'];
    case 'budaya':
      return ['Budaya'];
    case 'pantai':
      return ['Bahari'];
    case 'belanja':
      return ['Pusat Perbelanjaan'];
    case 'ibadah':
      return ['Tempat Ibadah'];
    default:
      return [];
  }
}

function createCircularPhotoIcon(photoUrl, fallbackUrl, isSaved, name) {
  const ringColor = isSaved ? '#C95B6B' : '#0F5C5C';
  const size = isSaved ? 42 : 36;
  const safeUrl = escapeAttr(photoUrl);
  const safeFallback = escapeAttr(fallbackUrl);
  const safeAlt = escapeAttr(name);

  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;overflow:hidden;border:3px solid #FFFFFF;box-shadow:0 0 0 2px ${ringColor}, 0 4px 10px rgba(15,23,42,0.28);background:#E3EFEA;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform 0.15s ease;">
      <img src="${safeUrl}" alt="${safeAlt}" onerror="this.onerror=null;this.src='${safeFallback}'" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy" />
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function MapViewportSync({ selectedCity, points }) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (selectedCity && CITY_COORDS[selectedCity]) {
      const c = CITY_COORDS[selectedCity];
      map.flyTo([c.lat, c.lng], 12, { duration: 0.7 });
      return;
    }
    if (points.length >= 2) {
      const valid = points.filter(
        (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)
      );
      if (valid.length >= 2) {
        const bounds = L.latLngBounds(valid.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11, animate: true });
      }
    } else if (points.length === 1) {
      map.flyTo([points[0].lat, points[0].lng], 12, { duration: 0.6 });
    }
  }, [map, selectedCity, points.length]);

  return null;
}

class GlobeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-badge/50 text-center p-6">
          <GlobeIcon className="w-8 h-8 text-primary mb-2" strokeWidth={1.6} />
          <p className="font-heading font-bold text-sm text-text-primary">
            Globe 3D tidak tersedia di perangkat ini
          </p>
          <p className="text-xs text-text-secondary mt-1">
            Silakan gunakan tampilan Peta Detail 2D untuk menjelajahi lokasi.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function InteractiveGlobeView({ destinations, onSelectCity }) {
  const containerRef = useRef(null);
  const globeRef = useRef(null);
  const [size, setSize] = useState({ width: 640, height: 540 });

  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    globe.pointOfView(JAVA_VIEW, 0);

    const controls = globe.controls();
    if (controls) {
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 125;
      controls.maxDistance = 320;
      controls.autoRotate = false;
    }

    const scene = globe.scene();
    if (scene && !scene.userData.escapeLightConfigured) {
      const ambient = new THREE.AmbientLight(0xffffff, 2.2);
      const dir = new THREE.DirectionalLight(0xffffff, 1.3);
      dir.position.set(200, 120, 260);
      scene.add(ambient);
      scene.add(dir);
      scene.userData.escapeLightConfigured = true;
    }
  }, []);

  const citySummaryPins = useMemo(() => {
    return CITIES.map((city) => {
      const count = destinations.filter((d) => d.city === city).length;
      return {
        city,
        count,
        ...CITY_COORDS[city],
      };
    });
  }, [destinations]);

  const arcsData = useMemo(() => {
    const order = ['Jakarta', 'Bandung', 'Yogyakarta', 'Semarang', 'Surabaya'];
    const arcs = [];
    for (let i = 0; i < order.length - 1; i += 1) {
      const a = CITY_COORDS[order[i]];
      const b = CITY_COORDS[order[i + 1]];
      arcs.push({
        startLat: a.lat,
        startLng: a.lng,
        endLat: b.lat,
        endLng: b.lng,
      });
    }
    return arcs;
  }, []);

  const handleZoom = (delta) => {
    const globe = globeRef.current;
    if (!globe) return;
    const pov = globe.pointOfView();
    const nextAlt = Math.max(0.28, Math.min(2.1, (pov.altitude || 0.62) + delta));
    globe.pointOfView({ ...pov, altitude: nextAlt }, 300);
  };

  const handleResetView = () => {
    if (globeRef.current) {
      globeRef.current.pointOfView(JAVA_VIEW, 500);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#DCECF5]">
      <GlobeErrorBoundary>
        <Globe
          ref={globeRef}
          width={size.width}
          height={size.height}
          globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
          backgroundColor="rgba(0,0,0,0)"
          arcsData={arcsData}
          arcColor={() => '#C95B6B'}
          arcStroke={0.35}
          arcDashLength={1}
          arcDashGap={0}
          arcDashAnimateTime={0}
          arcAltitude={0.08}
          htmlElementsData={citySummaryPins}
          htmlElement={(d) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.style.transform = 'translate(-50%, -100%)';
            el.style.display = 'flex';
            el.style.flexDirection = 'column';
            el.style.alignItems = 'center';
            el.style.cursor = 'pointer';
            el.style.pointerEvents = 'auto';
            el.style.border = 'none';
            el.style.background = 'transparent';
            el.innerHTML = `
              <div style="background:#FFFFFF;border:2px solid #0F5C5C;color:#0F5C5C;font-family:inherit;font-size:11px;font-weight:700;padding:3px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 8px rgba(15,23,42,0.2);">
                ${escapeAttr(d.city)} · ${d.count}
              </div>
              <div style="width:12px;height:12px;margin-top:2px;border-radius:9999px;background:#C95B6B;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.3);"></div>
            `;
            el.setAttribute('aria-label', `Lihat destinasi ${d.city}`);
            el.onclick = (ev) => {
              ev.stopPropagation();
              const g = globeRef.current;
              if (g) g.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.25 }, 600);
              setTimeout(() => onSelectCity(d.city), 650);
            };
            return el;
          }}
        />
      </GlobeErrorBoundary>

      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => handleZoom(-0.18)}
          aria-label="Perbesar globe"
          className="w-8 h-8 rounded-full bg-bg-primary border border-border-subtle text-primary hover:bg-badge flex items-center justify-center shadow-sm"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(0.18)}
          aria-label="Perkecil globe"
          className="w-8 h-8 rounded-full bg-bg-primary border border-border-subtle text-primary hover:bg-badge flex items-center justify-center shadow-sm"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Atur ulang tampilan globe"
          className="w-8 h-8 rounded-full bg-bg-primary border border-border-subtle text-primary hover:bg-badge flex items-center justify-center shadow-sm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-center">
        <span className="px-3 py-1 rounded-full bg-bg-primary/95 border border-border-subtle text-[11px] font-medium text-text-secondary">
          Putar &amp; zoom bebas · Klik pin kota untuk menyaring peta
        </span>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  const {
    destinations,
    isLoadingDestinations,
    filters,
    simulation,
    isInTrip,
    handleToggleTrip,
    addTargetDay,
    setAddTargetDay,
    navigateTo,
    handleChangeDraft,
    handleApplySearch,
    handleResetFilters,
    openDrawer,
  } = useTrip();

  const [viewFade, setViewFade] = useState(false); // true = sedang memudar
  const [viewMode, setViewMode] = useState('globe'); // Default: Globe 3D, klik kota -> Peta Detail
  const [selectedCity, setSelectedCity] = useState(
    () => (Array.isArray(filters.cities) && filters.cities[0]) || ''
  );
  const [activeMood, setActiveMood] = useState(() =>
    categoryArrayToPill(filters.categories)
  );
  const [priceRange, setPriceRange] = useState('all');
  const [distance, setDistance] = useState(filters.distancePref || 'all');
  const cap = budgetCap(filters.totalBudget, simulation.group_size);
  const [sortBy, setSortBy] = useState('rating');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Sinkronkan ketika filters diubah dari luar (Beranda / Pop-up Maskot / Inspirasi)
  useEffect(() => {
    setSelectedCity((Array.isArray(filters.cities) && filters.cities[0]) || '');
    setActiveMood(categoryArrayToPill(filters.categories));
    setPriceRange('all');
    setDistance(filters.distancePref || 'all');
    setVisibleCount(PAGE_SIZE);
  }, [filters, simulation.group_size]);

  const activeList = useMemo(() => {
    const minRating =
      filters.minRating && filters.minRating !== 'all'
        ? Number(filters.minRating)
        : 0;

    const filtered = destinations.filter((dest) => {
      if (selectedCity && dest.city !== selectedCity) return false;
      if (!matchesMoodPill(dest, activeMood)) return false;
      if (!matchesPrice(dest.price, priceRange, cap)) return false;
      if (!matchesDistance(dest.distance_km, distance)) return false;
      if (minRating > 0 && dest.rating < minRating) return false;
      return true;
    });

    return sortAndBalanceDestinations(filtered, sortBy);
  }, [destinations, selectedCity, activeMood, priceRange, distance, cap, filters.minRating, sortBy]);

  const topPicks = useMemo(() => activeList.slice(0, 3), [activeList]);
  const otherDestinations = useMemo(() => activeList.slice(3), [activeList]);

  const paginatedList = useMemo(
    () => otherDestinations.slice(0, visibleCount),
    [otherDestinations, visibleCount]
  );

  const mapMarkers = useMemo(
    () =>
      activeList
        .filter((d) => Number.isFinite(d.lat) && Number.isFinite(d.lng))
        .slice(0, MAX_MAP_MARKERS),
    [activeList]
  );

  const remainingCount = Math.max(0, otherDestinations.length - paginatedList.length);

  const handleResetAll = () => {
    setSelectedCity('');
    setActiveMood('all');
    setPriceRange('all');
    setDistance('all');
    setSortBy('rating');
    setVisibleCount(PAGE_SIZE);
    handleResetFilters();
  };

  const handleSelectCityFromGlobe = (city) => {
    const y = window.scrollY;
    setSelectedCity(city);
    const next = {
      ...filters,
      cities: city ? [city] : [],
      categories: pillToCategoryArray(activeMood),
    };
    handleChangeDraft(next);
    // Globe memudar dulu, baru peta muncul; posisi scroll dijaga
    setViewFade(true);
    window.setTimeout(() => {
      setViewMode('map');
      handleApplySearch(next);
      window.requestAnimationFrame(() => window.scrollTo(0, y));
      window.setTimeout(() => window.scrollTo(0, y), 60);
      window.requestAnimationFrame(() => setViewFade(false));
    }, 320);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {addTargetDay && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-badge px-4 py-3 text-sm text-text-primary"
        >
          <span>
            Menambah destinasi ke{' '}
            <strong className="font-heading text-primary">Hari {addTargetDay}</strong>
            . Tekan + pada tempat yang kamu mau.
          </span>
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigateTo('rencana');
              }}
              className="px-3 py-1.5 rounded-full bg-primary text-white font-heading font-semibold text-xs"
            >
              Selesai, lihat rencana
            </button>
            <button
              type="button"
              onClick={() => setAddTargetDay(null)}
              className="px-3 py-1.5 rounded-full bg-bg-primary border border-border-subtle text-text-secondary font-heading font-semibold text-xs"
            >
              Batal
            </button>
          </span>
        </div>
      )}
      {/* Header Halaman */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-badge text-primary font-heading font-semibold text-xs mb-2">
            <MapPin className="w-3.5 h-3.5" strokeWidth={1.8} />
            Eksplorasi Lintas 5 Kota di Pulau Jawa
          </span>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-text-primary">
            Jelajahi 5 kota di Pulau Jawa lewat peta interaktif
          </h1>
          <p className="mt-1 text-sm text-text-secondary max-w-2xl">
            Bandingkan destinasi lintas Bandung, Yogyakarta, Jakarta, Semarang,
            dan Surabaya. Saring suasana serta batas tiket, lalu klik pin foto di
            peta untuk melihat detail atau menyimpannya ke rencana perjalanan.
          </p>
        </div>

        {(selectedCity || activeMood !== 'all' || priceRange !== 'all' || distance !== 'all' || cap !== null) && (
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-bg-primary border border-border-subtle hover:border-primary text-primary font-heading font-semibold text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      {cap !== null && (
        <div className="mb-3 rounded-2xl bg-badge px-4 py-3 text-sm text-text-primary">
          Budget <strong>{formatRupiah(filters.totalBudget)}</strong> untuk{' '}
          {Math.max(1, Number(simulation.group_size) || 1)} orang: tiket sampai{' '}
          <strong>{formatRupiah(cap)} per orang</strong>
        </div>
      )}

      {/* Bilah Filter Horizontal Ringkas Lebar Penuh */}
      <div className="mb-6 bg-bg-primary border border-border-subtle rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-heading font-bold text-sm text-text-primary">
            <SlidersHorizontal className="w-4 h-4 text-primary" />
            Filter Suasana &amp; Anggaran
          </span>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-primary tabular-nums">
              {activeList.length} destinasi ditemukan
            </span>
            {activeList.length > MAX_MAP_MARKERS && viewMode === 'map' && (
              <span className="text-[11px] text-text-secondary">
                ({MAX_MAP_MARKERS} pin teratas tampil di peta)
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* Kota Tujuan */}
          <div className="lg:col-span-2">
            <label
              htmlFor="explore-city"
              className="block text-[11px] font-semibold text-text-secondary mb-1"
            >
              Kota Tujuan
            </label>
            <select
              id="explore-city"
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full h-10 px-3 rounded-xl bg-bg-secondary border border-border-subtle text-sm font-medium text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="">Semua Kota (5 Kota)</option>
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Urutkan */}
          <div className="lg:col-span-2">
            <label
              htmlFor="explore-sort"
              className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary mb-1"
            >
              <ArrowUpDown className="w-3 h-3 text-primary" />
              Urutkan
            </label>
            <select
              id="explore-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-bg-secondary border border-border-subtle text-sm font-medium text-text-primary focus:outline-none focus:border-primary"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 7 Pil Suasana / Kategori */}
          <div className="sm:col-span-2 lg:col-span-5">
            <span className="block text-[11px] font-semibold text-text-secondary mb-1">
              Suasana Liburan
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_PILLS.map((pill) => {
                const isActive = activeMood === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setActiveMood(pill.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-heading font-semibold border transition-colors ${
                      isActive
                        ? 'bg-primary text-white border-primary'
                        : 'bg-bg-secondary text-text-secondary border-border-subtle hover:border-primary hover:text-primary'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {[
            { title: 'Harga Tiket', options: priceOptions(cap), value: priceRange, set: setPriceRange, span: 'lg:col-span-7' },
            { title: 'Jarak dari Pusat Kota', options: DISTANCE_OPTIONS, value: distance, set: setDistance, span: 'lg:col-span-5' },
          ].map((group) => (
            <div key={group.title} role="group" aria-label={group.title} className={`sm:col-span-2 ${group.span}`}>
              <span className="block text-[11px] font-semibold text-text-secondary mb-1">{group.title}</span>
              <div className="flex flex-wrap gap-1.5">
                {group.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={group.value === opt.id}
                    onClick={() => {
                      group.set(opt.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-heading font-semibold border transition-colors ${
                      group.value === opt.id
                        ? 'bg-primary text-white border-primary'
                        : 'bg-bg-secondary text-text-secondary border-border-subtle hover:border-primary hover:text-primary'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-text-secondary">
          Jarak adalah perkiraan garis lurus dari titik tengah wisata kota, bukan jarak tempuh jalan.
        </p>
      </div>

      {/* Blok Atas: Split Sejajar (Pilihan Paling Cocok + Peta) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Kolom Kiri: Pilihan Paling Cocok (maks 3 kartu horizontal) */}
        <div className="lg:col-span-5 flex flex-col min-h-0 lg:h-[500px]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading font-bold text-base text-text-primary">
              Pilihan Paling Cocok
            </h2>
            <span className="text-xs text-text-secondary tabular-nums">
              {topPicks.length} teratas
            </span>
          </div>

          {isLoadingDestinations ? (
            <div className="flex-1 bg-bg-primary border border-border-subtle rounded-2xl p-8 text-center text-sm text-text-secondary flex items-center justify-center">
              Memuat daftar destinasi...
            </div>
          ) : activeList.length === 0 ? (
            <div className="flex-1 bg-bg-primary border border-border-subtle rounded-2xl p-8 text-center flex flex-col items-center justify-center">
              <p className="font-heading font-bold text-text-primary">
                Belum ada destinasi yang cocok
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Coba ubah kota, suasana, atau geser batas harga tiket ke kanan.
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="mt-4 px-5 py-2 rounded-full bg-primary text-white font-heading font-semibold text-xs hover:opacity-90"
              >
                Tampilkan Semua
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-3 min-h-0">
              {topPicks.map((dest) => {
                const isSaved = isInTrip(dest.id);
                const isHemat = dest.price <= 25000;

                return (
                  <article
                    key={dest.id}
                    onClick={() => openDrawer(dest)}
                    className="group cursor-pointer bg-bg-primary border border-border-subtle hover:border-primary rounded-2xl p-2.5 flex items-center gap-3.5 transition-colors flex-1 min-h-0"
                  >
                    <div className="relative w-28 sm:w-32 h-full min-h-[104px] shrink-0 overflow-hidden rounded-xl bg-badge">
                      <DestinationPhoto
                        id={dest.id}
                        name={dest.name}
                        city={dest.city}
                        category={dest.category}
                        imageUrl={dest.image_url}
                        className="w-full h-full object-cover rounded-xl transition-transform duration-300 group-hover:scale-105"
                      />
                      {isHemat && (
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-peach text-primary font-heading font-bold text-[10px] border border-primary/10">
                          Hemat
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-heading font-bold text-sm text-text-primary line-clamp-1">
                            {dest.name}
                          </h3>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleTrip(dest);
                            }}
                            aria-label={
                              isSaved
                                ? `Hapus ${dest.name} dari rencana trip`
                                : `Simpan ${dest.name} ke rencana trip`
                            }
                            className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${
                              isSaved
                                ? 'bg-primary text-white border-primary'
                                : 'bg-bg-primary text-primary border-border-subtle hover:bg-primary hover:text-white'
                            }`}
                          >
                            {isSaved ? (
                              <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                            ) : (
                              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                            )}
                          </button>
                        </div>

                        <p className="mt-1 text-[11px] text-text-secondary flex flex-wrap items-center gap-x-1">
                          <span>{dest.city}</span>
                          <span>·</span>
                          <span>{formatCategoryLabel(dest.category)}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Navigation className="w-2.5 h-2.5 text-primary" />
                            {dest.distance_km.toFixed(1)} km dari pusat
                          </span>
                        </p>
                      </div>

                      <p className="text-[11px] text-primary line-clamp-2">{matchReason(dest, cap)}</p>
                      <div className="flex items-center justify-between text-xs pt-2 tabular-nums">
                        <span className="font-heading font-bold text-primary">
                          {formatPriceShort(dest.price)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-text-primary">
                          <Star className="w-3 h-3 text-cta fill-cta" />
                          {dest.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Kolom Kanan: Peta Interaktif Sejajar (Default Peta 2D Leaflet + Toggle Globe 3D) */}
        <div className="lg:col-span-7 min-h-0">
          <div className="relative h-[460px] lg:h-[500px] min-h-0 w-full rounded-2xl overflow-hidden border border-border-subtle bg-bg-primary">
            {/* Switch Segmented Pill: Globe 3D (Default) ↔ Peta Detail */}
            <div className="absolute top-3 left-3 z-[500] inline-flex items-center p-1 rounded-full bg-bg-primary border border-border-subtle shadow-sm">
              <button
                type="button"
                onClick={() => setViewMode('globe')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-heading font-semibold transition-colors ${
                  viewMode === 'globe'
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:text-primary'
                }`}
              >
                <GlobeIcon className="w-3.5 h-3.5" />
                <span>Globe 3D</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-heading font-semibold transition-colors ${
                  viewMode === 'map'
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:text-primary'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Peta Detail</span>
              </button>
            </div>

            <div
              className="w-full h-full"
              style={{ opacity: viewFade ? 0 : 1, transition: 'opacity 320ms ease' }}
            >
            {viewMode === 'map' ? (
              <MapContainer
                center={[-7.2, 109.8]}
                zoom={7}
                scrollWheelZoom
                className="w-full h-full z-10"
              >
                <TileLayer
                  attribution='&copy; OpenStreetMap'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapViewportSync
                  selectedCity={selectedCity}
                  points={mapMarkers}
                />

                {mapMarkers.map((dest) => {
                  const isSaved = isInTrip(dest.id);
                  const photoUrl = resolveMarkerPhoto(dest);
                  const fallbackUrl = buildEditorialMarkerSvgDataUri(
                    dest.category
                  );
                  const icon = createCircularPhotoIcon(
                    photoUrl,
                    fallbackUrl,
                    isSaved,
                    dest.name
                  );

                  return (
                    <Marker
                      key={dest.id}
                      position={[dest.lat, dest.lng]}
                      icon={icon}
                    >
                      <Popup minWidth={220} maxWidth={250}>
                        <div className="space-y-2 p-0.5">
                          <div className="h-24 w-full rounded-lg overflow-hidden">
                            <DestinationPhoto
                              id={dest.id}
                              name={dest.name}
                              city={dest.city}
                              category={dest.category}
                              imageUrl={dest.image_url}
                              className="w-full h-full object-cover rounded-lg"
                            />
                          </div>
                          <div>
                            <p className="font-heading font-bold text-sm text-text-primary leading-snug line-clamp-1">
                              {dest.name}
                            </p>
                            <p className="text-[11px] text-text-secondary mt-0.5">
                              {dest.city} · {formatCategoryLabel(dest.category)}
                            </p>
                            <div className="flex items-center justify-between text-xs mt-1 tabular-nums">
                              <span className="font-heading font-bold text-primary">
                                {formatPriceShort(dest.price)}
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-semibold text-text-primary">
                                <Star className="w-3 h-3 text-cta fill-cta" />
                                {dest.rating.toFixed(1)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handleToggleTrip(dest)}
                              className={`flex-1 py-1.5 px-2.5 rounded-full text-[11px] font-heading font-semibold transition-colors ${
                                isSaved
                                  ? 'bg-primary text-white'
                                  : 'bg-cta text-white hover:bg-cta-hover'
                              }`}
                            >
                              {isSaved ? '✓ Tersimpan' : '+ Simpan ke Trip'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openDrawer(dest)}
                              className="py-1.5 px-2.5 rounded-full text-[11px] font-heading font-semibold border border-border-subtle text-primary hover:bg-badge transition-colors"
                            >
                              Detail
                            </button>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            ) : (
              <InteractiveGlobeView
                destinations={destinations}
                onSelectCity={handleSelectCityFromGlobe}
              />
            )}
            </div>
          </div>
        </div>
      </div>

      {/* Blok Bawah: Grid Penuh Destinasi Lainnya */}
      {!isLoadingDestinations && otherDestinations.length > 0 && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-lg text-text-primary">
              Destinasi Lainnya
            </h2>
            <p className="text-xs text-text-secondary tabular-nums">
              Menampilkan{' '}
              <strong className="text-primary">
                {paginatedList.length} dari {otherDestinations.length}
              </strong>{' '}
              destinasi
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedList.map((dest) => {
              const isSaved = isInTrip(dest.id);
              const isHemat = dest.price <= 25000;

              return (
                <article
                  key={dest.id}
                  onClick={() => openDrawer(dest)}
                  className="group cursor-pointer bg-bg-primary border border-border-subtle hover:border-primary rounded-2xl p-2.5 flex flex-col justify-between transition-colors"
                >
                  <div className="relative h-36 w-full overflow-hidden rounded-xl bg-badge">
                    <DestinationPhoto
                      id={dest.id}
                      name={dest.name}
                      city={dest.city}
                      category={dest.category}
                      imageUrl={dest.image_url}
                      className="h-36 w-full object-cover rounded-xl transition-transform duration-300 group-hover:scale-105"
                    />
                    {isHemat && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-peach text-primary font-heading font-bold text-[10px] border border-primary/10">
                        Hemat
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleTrip(dest);
                      }}
                      aria-label={
                        isSaved
                          ? `Hapus ${dest.name} dari rencana trip`
                          : `Simpan ${dest.name} ke rencana trip`
                      }
                      className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                        isSaved
                          ? 'bg-primary text-white border-primary'
                          : 'bg-bg-primary text-primary border-border-subtle hover:bg-primary hover:text-white'
                      }`}
                    >
                      {isSaved ? (
                        <Check className="w-4 h-4" strokeWidth={2.2} />
                      ) : (
                        <Plus className="w-4 h-4" strokeWidth={2.2} />
                      )}
                    </button>
                  </div>

                  <div className="pt-2.5 px-1 pb-0.5 space-y-1">
                    <h3 className="font-heading font-bold text-sm text-text-primary line-clamp-1">
                      {dest.name}
                    </h3>
                    <p className="text-[11px] text-text-secondary flex flex-wrap items-center gap-x-1">
                      <span>{dest.city}</span>
                      <span>·</span>
                      <span>{formatCategoryLabel(dest.category)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Navigation className="w-2.5 h-2.5 text-primary" />
                        {dest.distance_km.toFixed(1)} km dari pusat
                      </span>
                    </p>
                    <p className="text-[11px] text-primary line-clamp-2">{matchReason(dest, cap)}</p>
                    <div className="flex items-center justify-between text-xs pt-0.5 tabular-nums">
                      <span className="font-heading font-bold text-primary">
                        {formatPriceShort(dest.price)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-text-primary">
                        <Star className="w-3 h-3 text-cta fill-cta" />
                        {dest.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-full bg-bg-primary border border-primary text-primary hover:bg-badge font-heading font-semibold text-xs sm:text-sm tabular-nums transition-colors"
              >
                Muat Lebih Banyak ({remainingCount} tersisa)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
