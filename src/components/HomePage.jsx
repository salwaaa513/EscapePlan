import { useMemo, useState } from 'react';
import {
  MapPin,
  Wallet,
  Users,
  SlidersHorizontal,
  Search,
  Star,
  Plus,
  Check,
  Navigation,
  ArrowRight,
} from 'lucide-react';
import HeroSection from './HeroSection';
import DestinationPhoto from './DestinationPhoto';
import { useTrip } from '../context/TripContext';
import { formatCategoryLabel } from '../utils/mlEngine';
import { sortAndBalanceDestinations } from '../utils/destinationCuration';

const CITIES = ['Bandung', 'Yogyakarta', 'Jakarta', 'Semarang', 'Surabaya'];

const CITY_SHOWCASE_META = {
  Bandung: {
    subtitle: 'Sejuk, kafe estetik & alam',
    sampleSpot: 'Jalan Braga',
  },
  Yogyakarta: {
    subtitle: 'Candi, budaya & pantai selatan',
    sampleSpot: 'Candi Prambanan',
  },
  Jakarta: {
    subtitle: 'Kota tua, taman & hiburan',
    sampleSpot: 'Monumen Nasional',
  },
  Semarang: {
    subtitle: 'Arsitektur klasik & bukit sejuk',
    sampleSpot: 'Lawang Sewu',
  },
  Surabaya: {
    subtitle: 'Sejarah, taman & pesisir timur',
    sampleSpot: 'Tugu Pahlawan',
  },
};

const CATEGORY_PILLS = [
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

function matchesHomePill(dest, pillId) {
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

function pillToDatasetCategories(pillId) {
  switch (pillId) {
    case 'alam':
      return ['Cagar Alam'];
    case 'budaya':
      return ['Budaya'];
    case 'pantai':
      return ['Bahari'];
    case 'belanja':
    case 'kuliner':
      return ['Pusat Perbelanjaan'];
    case 'ibadah':
      return ['Tempat Ibadah'];
    default:
      return [];
  }
}

export default function HomePage() {
  const {
    destinations,
    simulation,
    draftFilters,
    isInTrip,
    handleChangeDraft,
    handleApplySearch,
    handleExploreCity,
    openCityPage,
    handleToggleTrip,
    navigateTo,
    openDrawer,
  } = useTrip();

  const [searchCity, setSearchCity] = useState(
    draftFilters.cities?.[0] || ''
  );
  const [searchBudget, setSearchBudget] = useState(
    draftFilters.totalBudget || ''
  );
  const [activePill, setActivePill] = useState('all');

  const groupSize = Math.max(1, Number(simulation.group_size) || 1);

  const handleGroupChange = (nextGroup) => {
    const safe = Math.max(1, Math.min(50, nextGroup));
    handleChangeDraft({ ...draftFilters, groupSize: safe });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const mappedCats = pillToDatasetCategories(activePill);
    const parsedBudget = searchBudget === '' ? '' : Math.max(0, Number(searchBudget));

    if (searchCity) {
      openCityPage(searchCity, null, {
        category: activePill,
        categories: mappedCats,
        totalBudget: parsedBudget,
        groupSize,
      });
      return;
    }

    handleApplySearch({
      ...draftFilters,
      cities: [],
      categories: mappedCats,
      totalBudget: parsedBudget,
      groupSize,
    });
  };

  // Ringkasan 5 kota utama dari 437 data riil
  const cityCards = useMemo(() => {
    return CITIES.map((city) => {
      const cityItems = destinations.filter((d) => d.city === city);
      const minPrice =
        cityItems.length > 0
          ? Math.min(...cityItems.map((d) => d.price))
          : 0;
      const meta = CITY_SHOWCASE_META[city] || {
        subtitle: 'Beragam pilihan wisata',
        sampleSpot: city,
      };
      return {
        city,
        count: cityItems.length,
        minPrice,
        subtitle: meta.subtitle,
        sampleSpot: meta.sampleSpot,
      };
    });
  }, [destinations]);

  // Duplikasi track agar marquee bergerak terus tanpa jeda
  const marqueeItems = useMemo(() => [...cityCards, ...cityCards], [cityCards]);

  // 5 Destinasi Populer · Rating Tertinggi (tersaring oleh pil kategori & seimbang)
  const popularDestinations = useMemo(() => {
    const filtered = destinations.filter((dest) =>
      matchesHomePill(dest, activePill)
    );
    return sortAndBalanceDestinations(filtered, 'recommended').slice(0, 5);
  }, [destinations, activePill]);

  return (
    <div className="w-full">
      {/* 1. Hero Collage dengan Gradasi Kabut Bawah */}
      <HeroSection onExploreClick={() => navigateTo('jelajah')} />

      {/* 2. Floating Search Bar & 7 Pil Kategori Tepat di Bawah Hero */}
      <section className="relative z-30 -mt-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <form
            id="cari-liburan"
            onSubmit={handleSearchSubmit}
            className="bg-bg-primary border border-border-subtle rounded-2xl p-3 sm:p-4 shadow-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
              {/* Kota Tujuan */}
              <div className="lg:col-span-4 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-bg-secondary border border-border-subtle">
                <MapPin className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="home-city"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-text-secondary"
                  >
                    Kota Tujuan
                  </label>
                  <select
                    id="home-city"
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    className="w-full bg-transparent text-sm font-heading font-semibold text-text-primary focus:outline-none"
                  >
                    <option value="">Semua Kota (5 Kota)</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Budget */}
              <div className="lg:col-span-3 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-bg-secondary border border-border-subtle">
                <Wallet className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="home-budget"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-text-secondary"
                  >
                    Total Budget (Rp)
                  </label>
                  <input
                    id="home-budget"
                    type="number"
                    min="0"
                    step="5000"
                    placeholder="Bebas"
                    value={searchBudget}
                    onChange={(e) => setSearchBudget(e.target.value)}
                    className="w-full bg-transparent text-sm font-heading font-semibold text-text-primary placeholder:text-text-secondary/60 tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              {/* Orang (sinkron dengan simulation.group_size) */}
              <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2 rounded-xl bg-bg-secondary border border-border-subtle">
                <Users className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
                    Orang
                  </span>
                  <div className="flex items-center justify-between text-sm font-heading font-semibold text-text-primary tabular-nums">
                    <button
                      type="button"
                      onClick={() => handleGroupChange(groupSize - 1)}
                      aria-label="Kurangi orang"
                      className="w-5 h-5 rounded-full hover:bg-badge text-primary flex items-center justify-center"
                    >
                      -
                    </button>
                    <span>{groupSize}</span>
                    <button
                      type="button"
                      onClick={() => handleGroupChange(groupSize + 1)}
                      aria-label="Tambah orang"
                      className="w-5 h-5 rounded-full hover:bg-badge text-primary flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Tombol Filter & Cari */}
              <div className="lg:col-span-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('jelajah')}
                  className="flex-1 h-12 px-3 rounded-xl bg-bg-primary border border-border-subtle hover:border-primary text-primary font-heading font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
                  <span>Filter</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 h-12 px-4 rounded-xl bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Search className="w-4 h-4" strokeWidth={2} />
                  <span>Cari</span>
                </button>
              </div>
            </div>
          </form>

          {/* 7 Pil Kategori */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {CATEGORY_PILLS.map((pill) => {
              const isActive = activePill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActivePill(pill.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-heading font-semibold border transition-colors ${
                    isActive
                      ? 'bg-primary text-white border-primary'
                      : 'bg-bg-primary text-text-secondary border-border-subtle hover:border-primary hover:text-primary'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Marquee 5 Kota Utama (Bergerak Horizontal, Pause on Hover) */}
      <section className="py-16 sm:py-20 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-text-primary">
              Jelajahi 5 Kota Utama
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Klik kota untuk eksplorasi spot pilihan dari total{' '}
              <span className="font-semibold text-primary tabular-nums">
                {destinations.length || 437}
              </span>{' '}
              destinasi.
            </p>
          </div>
          <span className="text-xs font-heading font-semibold text-primary">
            Klik kota untuk eksplorasi
          </span>
        </div>

        <div className="w-full overflow-hidden">
          <div className="animate-city-marquee hover:[animation-play-state:paused] gap-4 px-4">
            {marqueeItems.map((cityObj, idx) => (
              <button
                key={`${cityObj.city}-${idx}`}
                type="button"
                onClick={() => handleExploreCity(cityObj.city)}
                className="group w-[260px] sm:w-[285px] shrink-0 text-left bg-bg-primary border border-border-subtle hover:border-primary rounded-2xl overflow-hidden transition-colors"
              >
                <div className="relative h-36 w-full overflow-hidden bg-badge">
                  <DestinationPhoto
                    name={cityObj.city}
                    city={cityObj.city}
                    category="Budaya"
                    variant="hero"
                    useCityHero
                    fallbackLabel={cityObj.city}
                    className="h-36 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-bg-primary border border-border-subtle text-primary font-heading font-bold text-[11px] tabular-nums">
                    {cityObj.count} tempat
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-base text-text-primary truncate">
                      {cityObj.city}
                    </h3>
                    <p className="text-xs text-text-secondary truncate">
                      {cityObj.subtitle}
                    </p>
                    <p className="mt-1.5 text-xs font-heading font-semibold text-primary tabular-nums">
                      Mulai {formatPriceShort(cityObj.minPrice)}
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-badge text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Destinasi Populer · Rating Tertinggi (Statis, 5 Kartu) */}
      <section className="pb-20 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-text-primary">
                Destinasi Populer · Rating Tertinggi
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Pilihan favorit pengunjung sesuai kategori yang kamu pilih.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('jelajah')}
              className="inline-flex items-center gap-1.5 text-sm font-heading font-semibold text-primary hover:underline"
            >
              <span>Lihat semua destinasi</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          {popularDestinations.length === 0 ? (
            <div className="bg-bg-primary border border-border-subtle rounded-2xl p-8 text-center">
              <p className="font-heading font-semibold text-text-primary">
                Memuat destinasi populer...
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {popularDestinations.map((dest) => {
                const isSaved = isInTrip(dest.id);
                const isHemat = dest.price <= 25000;

                return (
                  <article
                    key={dest.id}
                    onClick={() => handleExploreCity(dest.city, dest)}
                    className="group cursor-pointer bg-bg-primary border border-border-subtle hover:border-primary rounded-2xl p-2.5 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="relative h-36 w-full overflow-hidden rounded-xl bg-badge">
                        <DestinationPhoto
                          id={dest.id}
                          name={dest.name}
                          city={dest.city}
                          category={dest.category}
                          imageUrl={dest.image_url}
                          fallbackLabel={formatCategoryLabel(dest.category)}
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

                      {/* 3 Baris Teks Bersih */}
                      <div className="pt-3 px-1 pb-1 space-y-1">
                        <h3 className="font-heading font-bold text-sm text-text-primary line-clamp-1">
                          {dest.name}
                        </h3>
                        <p className="text-[11px] text-text-secondary line-clamp-1 inline-flex items-center gap-1">
                          <span>{dest.city}</span>
                          <span>·</span>
                          <span>{formatCategoryLabel(dest.category)}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Navigation className="w-2.5 h-2.5 text-primary" />
                            {dest.distance_km.toFixed(1)} km
                          </span>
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
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
