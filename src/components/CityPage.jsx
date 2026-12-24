import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Star,
  Plus,
  Check,
  Heart,
  Search,
  Navigation,
  SlidersHorizontal,
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { formatCategoryLabel } from '../utils/mlEngine';
import {
  sortAndBalanceDestinations,
} from '../utils/destinationCuration';
import { budgetCap, formatRupiah, matchesPrice, priceOptions } from '../utils/priceFilter';
import DestinationPhoto from './DestinationPhoto';

const PAGE_SIZE = 12;

const CITY_HERO_META = {
  Bandung: {
    province: 'Jawa Barat',
    spot: 'Jalan Braga',
    tagline: 'Udara pegunungan sejuk, kafe estetik, dan sudut kota klasik.',
  },
  Yogyakarta: {
    province: 'DI Yogyakarta',
    spot: 'Candi Prambanan',
    tagline: 'Harmoni candi bersejarah, seni jalanan, dan pantai selatan.',
  },
  Jakarta: {
    province: 'DKI Jakarta',
    spot: 'Monumen Nasional',
    tagline: 'Perpaduan kota tua, ruang terbuka hijau, dan hiburan seru.',
  },
  Semarang: {
    province: 'Jawa Tengah',
    spot: 'Lawang Sewu',
    tagline: 'Pesona arsitektur klasik, sejarah panjang, dan bukit menawan.',
  },
  Surabaya: {
    province: 'Jawa Timur',
    spot: 'Tugu Pahlawan',
    tagline: 'Landmark bersejarah, taman kota asri, dan pesisir timur Jawa.',
  },
};

const CITY_CATEGORIES = [
  { id: 'all', label: 'Semua' },
  { id: 'alam', label: 'Alam' },
  { id: 'budaya', label: 'Budaya' },
  { id: 'pantai', label: 'Pantai' },
  { id: 'kuliner', label: 'Kuliner' },
  { id: 'belanja', label: 'Belanja' },
  { id: 'ibadah', label: 'Ibadah' },
];

function formatPriceShort(price) {
  if (!price || price === 0) return 'Gratis';
  return `Rp${Number(price).toLocaleString('id-ID')}`;
}

function matchesCityCategory(dest, pillId) {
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

export default function CityPage({ city, featuredDest }) {
  const {
    destinations,
    isInTrip,
    initialCityFilters,
    handleToggleTrip,
    handleApplySearch,
    closeCityPage,
    openDrawer,
  } = useTrip();

  const resultsRef = useRef(null);
  const cap = budgetCap(initialCityFilters?.totalBudget, initialCityFilters?.groupSize);

  const [draftSearch, setDraftSearch] = useState('');
  const [draftDistance, setDraftDistance] = useState('all');
  const [draftCategory, setDraftCategory] = useState('all');
  const [draftBudget, setDraftBudget] = useState('all');
  const [draftSort, setDraftSort] = useState('rating');

  const [searchQuery, setSearchQuery] = useState('');
  const [distanceFilter, setDistanceFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [sortBy, setSortBy] = useState('rating');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const initCat = initialCityFilters?.category || 'all';

    setDraftSearch('');
    setDraftDistance('all');
    setDraftCategory(initCat);
    setDraftBudget('all');
    setDraftSort('rating');

    setSearchQuery('');
    setDistanceFilter('all');
    setCategoryFilter(initCat);
    setBudgetFilter('all');
    setSortBy('rating');
    setVisibleCount(PAGE_SIZE);
  }, [city, initialCityFilters]);

  const handleApplyCityFilters = () => {
    setSearchQuery(draftSearch.trim());
    setDistanceFilter(draftDistance);
    setCategoryFilter(draftCategory);
    setBudgetFilter(draftBudget);
    setSortBy(draftSort);
    setVisibleCount(PAGE_SIZE);
    if (resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [distanceFilter, categoryFilter, budgetFilter, cap, sortBy]);

  const cityDestinations = useMemo(
    () => destinations.filter((d) => d.city === city),
    [destinations, city]
  );

  const priceStats = useMemo(() => {
    if (cityDestinations.length === 0) return { min: 0, max: 0 };
    const prices = cityDestinations.map((d) => d.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }, [cityDestinations]);

  // 3 lingkaran foto sorotan di sisi kanan Hero
  const highlights = useMemo(() => {
    const sorted = [...cityDestinations].sort(
      (a, b) => b.rating - a.rating || a.price - b.price
    );
    if (featuredDest && featuredDest.city === city) {
      const rest = sorted.filter((d) => d.id !== featuredDest.id);
      return [featuredDest, ...rest].slice(0, 3);
    }
    return sorted.slice(0, 3);
  }, [cityDestinations, featuredDest, city]);

  const filteredList = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const filtered = cityDestinations.filter((d) => {
      if (q) {
        const hay = `${d.name} ${d.description || ''} ${d.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!matchesCityCategory(d, categoryFilter)) return false;

      if (distanceFilter === 'near' && d.distance_km >= 5) return false;
      if (
        distanceFilter === 'medium' &&
        (d.distance_km < 5 || d.distance_km > 15)
      ) {
        return false;
      }
      if (distanceFilter === 'far' && d.distance_km <= 15) return false;

      if (!matchesPrice(d.price, budgetFilter, cap)) return false;

      return true;
    });

    return sortAndBalanceDestinations(filtered, sortBy);
  }, [cityDestinations, searchQuery, categoryFilter, distanceFilter, budgetFilter, cap, sortBy]);

  const paginatedList = useMemo(
    () => filteredList.slice(0, visibleCount),
    [filteredList, visibleCount]
  );

  const remainingCount = Math.max(0, filteredList.length - paginatedList.length);
  const heroMeta = CITY_HERO_META[city] || {
    spot: city,
    tagline: 'Temukan spot pilihan terbaik di kota ini.',
  };

  return (
    <div className="w-full -mt-[68px]">
      {/* Hero Full-Width menyatu ke .bg-warm-contour */}
      <section className="relative w-full min-h-[540px] sm:min-h-[580px] flex items-center overflow-visible">
        {/* Foto Latar Hero dengan mask-image memudar halus mendekati area awan */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)',
          }}
        >
          <DestinationPhoto
            name={city}
            city={city}
            category="Budaya"
            variant="hero"
            useCityHero
            fallbackLabel={city}
            className="w-full h-full object-cover object-center"
          />
          {/* Overlay gelap-hangat tipis hanya di tengah foto untuk keterbacaan teks */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 35% 45%, rgba(15, 23, 42, 0.48) 0%, rgba(15, 23, 42, 0.22) 55%, rgba(15, 23, 42, 0) 85%)',
            }}
          />
        </div>

        {/* 2 Lapis Gambar Awan Asli di Tepi Bawah Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[230px] overflow-hidden"
        >
          <img
            src="/images/hero-clouds.png"
            alt=""
            className="absolute bottom-6 left-[-5%] w-[110%] max-w-none h-[150px] sm:h-[210px] object-cover object-top opacity-75 z-[5] scale-x-[-1]"
          />
          <img
            src="/images/hero-clouds.png"
            alt=""
            className="absolute bottom-[-10px] left-[-2%] w-[104%] max-w-none h-[140px] sm:h-[195px] object-cover object-top opacity-100 z-[10]"
          />
          <div
            className="absolute bottom-0 inset-x-0 h-16 z-[12] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(250,247,242,0) 0%, rgba(250,247,242,0.85) 65%, #FAF7F2 100%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 pt-28 pb-24">
          <button
            type="button"
            onClick={closeCityPage}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-bg-primary/90 backdrop-blur-sm text-primary border border-border-subtle hover:bg-badge font-heading font-semibold text-xs transition-colors mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Kembali</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Sisi Kiri-Tengah: Judul Editorial 2 Baris */}
            <div className="lg:col-span-7">
              <p className="font-heading font-bold text-xs sm:text-sm uppercase tracking-[0.28em] text-white/90 [text-shadow:0_1px_8px_rgba(15,23,42,0.45)]">
                WELCOME TO
              </p>
              <h1
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                className="mt-1 font-extrabold text-5xl sm:text-7xl tracking-tight text-white [text-shadow:0_4px_18px_rgba(15,23,42,0.38)]"
              >
                {city.toUpperCase()}
              </h1>

              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF7F2]/95 text-primary font-heading font-semibold text-xs shadow-sm tabular-nums">
                <span>
                  {heroMeta.province || 'Pulau Jawa'} · {cityDestinations.length}{' '}
                  Destinasi Wisata
                </span>
              </div>

              <p className="mt-3.5 text-sm sm:text-base text-white/95 max-w-xl leading-relaxed line-clamp-2 [text-shadow:0_1px_8px_rgba(15,23,42,0.4)]">
                {heroMeta.tagline}
              </p>
            </div>

            {/* Sisi Kanan: 3 Spot Unik Formasi Segitiga Melingkar */}
            <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
              <div className="relative w-[290px] sm:w-[330px] h-[250px] sm:h-[270px]">
                {/* Garis Orbit Tipis Transparan */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-full border border-white/30"
                />

                {highlights.slice(0, 3).map((spot, idx) => {
                  const isFeatured =
                    idx === 0 && featuredDest && featuredDest.city === city;
                  const posClasses =
                    idx === 0
                      ? 'left-2 top-1/2 -translate-y-1/2'
                      : idx === 1
                      ? 'right-3 top-2'
                      : 'right-5 bottom-2';
                  const sizeClasses =
                    idx === 0
                      ? 'w-28 h-28 sm:w-32 sm:h-32'
                      : 'w-22 h-22 sm:w-24 sm:h-24';

                  return (
                    <motion.button
                      key={spot.id}
                      type="button"
                      onClick={() => openDrawer(spot)}
                      animate={{ y: [0, -6, 0] }}
                      transition={{
                        duration: 4.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.7,
                      }}
                      className={`group absolute ${posClasses} z-10 flex flex-col items-center focus:outline-none`}
                    >
                      <div
                        className={`relative rounded-full overflow-hidden border-[3px] border-white shadow-lg transition-transform duration-200 group-hover:scale-105 ${sizeClasses}`}
                      >
                        <DestinationPhoto
                          id={spot.id}
                          name={spot.name}
                          city={spot.city}
                          category={spot.category}
                          imageUrl={spot.image_url}
                          fallbackLabel={spot.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {isFeatured && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-heading font-bold shadow">
                          Pilihanmu #1
                        </span>
                      )}

                      <span className="-mt-3 relative z-20 max-w-[128px] px-2.5 py-0.5 rounded-full bg-white text-primary font-heading font-bold text-[10px] sm:text-[11px] line-clamp-1 shadow-md border border-border-subtle">
                        {spot.name}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <p className="mt-2 text-xs font-heading font-semibold text-white/95 [text-shadow:0_1px_6px_rgba(15,23,42,0.45)]">
                ✦ 3 Spot Unik Terpopuler
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bilah Filter Melayang 1 Baris Ramping */}
      <section className="relative z-20 -mt-12 sm:-mt-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto bg-bg-primary border border-border-subtle rounded-2xl lg:rounded-full p-2.5 sm:p-3 shadow-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto] gap-2.5 items-center">
            {/* Input Cari Cepat */}
            <div className="relative">
              <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyCityFilters();
                }}
                placeholder={`Cari tempat wisata di ${city}...`}
                className="w-full h-10 pl-9 pr-3 rounded-xl lg:rounded-full bg-bg-secondary border border-border-subtle text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-primary"
              />
            </div>

            {/* Jarak */}
            <div>
              <select
                id="city-distance"
                aria-label="Jarak"
                value={draftDistance}
                onChange={(e) => setDraftDistance(e.target.value)}
                className="w-full h-10 px-3 rounded-xl lg:rounded-full bg-bg-secondary border border-border-subtle text-xs sm:text-sm font-medium text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="all">Dari pusat: Semua</option>
                <option value="near">Dekat (&lt; 5 km)</option>
                <option value="medium">Sedang (5–15 km)</option>
                <option value="far">Jauh (&gt; 15 km)</option>
              </select>
            </div>

            {/* Kategori */}
            <div>
              <select
                id="city-category"
                aria-label="Kategori"
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl lg:rounded-full bg-bg-secondary border border-border-subtle text-xs sm:text-sm font-medium text-text-primary focus:outline-none focus:border-primary"
              >
                {CITY_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.id === 'all' ? 'Kategori: Semua' : cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Anggaran Tiket */}
            <div>
              <select
                id="city-budget"
                aria-label="Anggaran Tiket"
                value={draftBudget}
                onChange={(e) => setDraftBudget(e.target.value)}
                className="w-full h-10 px-3 rounded-xl lg:rounded-full bg-bg-secondary border border-border-subtle text-xs sm:text-sm font-medium text-text-primary focus:outline-none focus:border-primary"
              >
                {priceOptions(cap).map((range) => (
                  <option key={range.id} value={range.id}>
                    {range.id !== 'all' ? range.label : cap === null ? 'Tiket: Semua' : `Tiket ≤ ${formatRupiah(cap)}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Urutkan */}
            <div>
              <select
                id="city-sort"
                aria-label="Urutkan"
                value={draftSort}
                onChange={(e) => setDraftSort(e.target.value)}
                className="w-full h-10 px-3 rounded-xl lg:rounded-full bg-bg-secondary border border-border-subtle text-xs sm:text-sm font-medium text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="rating">Urutkan: Rating</option>
                <option value="cheapest">Termurah</option>
                <option value="nearest">Terdekat</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleApplyCityFilters}
              aria-label="Terapkan filter kota"
              className="w-full lg:w-10 h-10 rounded-full bg-primary hover:opacity-90 text-white flex items-center justify-center transition-opacity"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </section>

      {/* Grid Kartu Destinasi Kota */}
      <section ref={resultsRef} className="py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-text-primary">
                Rekomendasi Terbaik untuk Kamu
              </h2>
              <span className="px-3 py-1 rounded-full bg-badge text-primary font-heading font-semibold text-[11px]">
                Klik destinasi untuk melihat info lengkap
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                handleApplySearch({
                  cities: [city],
                  categories: [],
                  totalBudget: initialCityFilters?.totalBudget ?? '',
                  groupSize: initialCityFilters?.groupSize ?? 1,
                  distancePref: distanceFilter,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-bg-primary border border-border-subtle hover:border-primary text-primary font-heading font-semibold text-xs transition-colors"
            >
              <span>Lihat di Peta</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {filteredList.length === 0 ? (
            <div className="bg-bg-primary border border-border-subtle rounded-2xl p-10 text-center">
              <p className="font-heading font-bold text-lg text-text-primary">
                Belum ada destinasi yang cocok
              </p>
              <p className="mt-1 text-sm text-text-secondary">
                Coba longgarkan filter jarak, kategori, atau anggaran tiket.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDistanceFilter('all');
                  setCategoryFilter('all');
                  setBudgetFilter('all');
                }}
                className="mt-4 px-5 py-2.5 rounded-full bg-primary text-white font-heading font-semibold text-sm hover:opacity-90"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

                      <div className="pt-3 px-1 pb-1 space-y-1">
                        <h3 className="font-heading font-bold text-sm text-text-primary line-clamp-1">
                          {dest.name}
                        </h3>
                        <p className="text-[11px] text-text-secondary line-clamp-1">
                          {formatCategoryLabel(dest.category)} ·{' '}
                          {dest.distance_km.toFixed(1)} km dari pusat
                        </p>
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
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="px-6 py-2.5 rounded-full bg-bg-primary border border-primary text-primary hover:bg-badge font-heading font-semibold text-sm tabular-nums transition-colors"
                  >
                    Muat Lebih Banyak ({remainingCount} tersisa)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
