import { useMemo } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ZAxis,
} from 'recharts';
import {
  Sparkles,
  ArrowRight,
  Star,
  MapPin,
  Wallet,
  Compass,
} from 'lucide-react';
import SegmentChart from './SegmentChart';
import { useTrip } from '../context/TripContext';
import { formatCategoryLabel } from '../utils/mlEngine';

const CITIES = ['Bandung', 'Yogyakarta', 'Jakarta', 'Semarang', 'Surabaya'];

const BENTO_MOODS = [
  {
    id: 'healing-alam',
    title: 'Healing Alam Murah',
    subtitle: 'Pegunungan sejuk & kebun hijau dengan tiket bersahabat.',
    photo:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Mount_Bromo_at_sunrise%2C_showing_its_volcanoes_and_Mount_Semeru_%28background%29.jpg/1280px-Mount_Bromo_at_sunrise%2C_showing_its_volcanoes_and_Mount_Semeru_%28background%29.jpg',
    filters: {
      categories: ['Cagar Alam'],
      totalBudget: 30000,
      priceRanges: ['free', 'under10k', '10k_25k'],
    },
    spanClass: 'md:col-span-7 min-h-[240px]',
  },
  {
    id: 'sejarah-budaya',
    title: 'Wisata Sejarah & Budaya',
    subtitle: 'Candi, museum, dan sudut kota klasik penuh cerita.',
    photo:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Pradaksina.jpg/1280px-Pradaksina.jpg',
    filters: {
      categories: ['Budaya'],
      totalBudget: '',
    },
    spanClass: 'md:col-span-5 min-h-[240px]',
  },
  {
    id: 'pantai-sunset',
    title: 'Pantai & Sunset',
    subtitle: 'Angin laut, pasir bersih, dan langit senja yang tenang.',
    photo:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/FishingKarimun.jpg/1280px-FishingKarimun.jpg',
    filters: {
      categories: ['Bahari'],
      totalBudget: '',
    },
    spanClass: 'md:col-span-5 min-h-[220px]',
  },
  {
    id: 'gratis-favorit',
    title: 'Spot Gratis Rating Tinggi',
    subtitle: 'Favorit pengunjung dengan biaya tiket masuk Rp0.',
    photo:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Malioboro_Street%2C_Yogyakarta.JPG/1280px-Malioboro_Street%2C_Yogyakarta.JPG',
    filters: {
      categories: [],
      priceRanges: ['free'],
      totalBudget: '',
      minRating: '4.5',
    },
    spanClass: 'md:col-span-7 min-h-[220px]',
  },
];

function formatPriceShort(price) {
  if (!price || price === 0) return 'Gratis';
  return `Rp${Number(price).toLocaleString('id-ID')}`;
}

function HiddenGemTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  const isGem = item.price <= 25000 && item.rating >= 4.5;

  return (
    <div className="bg-bg-primary border border-border-subtle rounded-xl p-3 shadow-md max-w-[240px]">
      <span
        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-heading font-bold ${
          isGem ? 'bg-peach text-cta' : 'bg-badge text-primary'
        }`}
      >
        {isGem ? 'Surga Tersembunyi' : item.city}
      </span>
      <p className="mt-1.5 font-heading font-bold text-sm text-text-primary leading-snug">
        {item.name}
      </p>
      <p className="text-[11px] text-text-secondary">
        {item.city} · {formatCategoryLabel(item.category)}
      </p>
      <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums">
        <span className="font-heading font-bold text-primary">
          {formatPriceShort(item.price)}
        </span>
        <span className="inline-flex items-center gap-0.5 font-semibold text-text-primary">
          <Star className="w-3 h-3 text-cta fill-cta" />
          {item.rating.toFixed(1)}
        </span>
      </div>
      <p className="mt-1 text-[10px] text-primary font-semibold">
        Klik titik untuk lihat detail →
      </p>
    </div>
  );
}

export default function InspirationPage() {
  const {
    destinations,
    applyFiltersAndExplore,
    openDrawer,
    openCityPage,
  } = useTrip();

  // Pisahkan data Surga Tersembunyi (tiket ≤ Rp25rb & rating ≥ 4.5) vs lainnya
  // Batasi sumbu harga hingga Rp150.000 agar sebaran hemat mudah dibaca
  const { hiddenGems, otherSpots } = useMemo(() => {
    const gems = [];
    const others = [];

    destinations.forEach((d) => {
      if (d.price > 150000 || d.rating < 3.8) return;
      if (d.price <= 25000 && d.rating >= 4.5) {
        gems.push(d);
      } else {
        others.push(d);
      }
    });

    return { hiddenGems: gems, otherSpots: others };
  }, [destinations]);

  // Daftar Kota Paling Ramah Kantong
  const cityBudgetRanking = useMemo(() => {
    return CITIES.map((city) => {
      const items = destinations.filter((d) => d.city === city);
      const count = items.length;
      if (count === 0) {
        return {
          city,
          count: 0,
          avgPrice: 0,
          budgetPct: 0,
          freeCount: 0,
        };
      }
      const total = items.reduce((sum, d) => sum + (Number(d.price) || 0), 0);
      const budgetItems = items.filter((d) => d.price <= 25000).length;
      const freeCount = items.filter((d) => d.price === 0).length;
      return {
        city,
        count,
        avgPrice: Math.round(total / count),
        budgetPct: Math.round((budgetItems / count) * 100),
        freeCount,
      };
    }).sort((a, b) => a.avgPrice - b.avgPrice || b.budgetPct - a.budgetPct);
  }, [destinations]);

  const handlePointClick = (entry) => {
    const dest = entry?.payload || entry;
    if (dest && dest.id !== undefined) {
      openDrawer(dest);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
      {/* Header Halaman */}
      <div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-badge text-primary font-heading font-semibold text-xs mb-2">
          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.8} />
          Inspirasi Liburan
        </span>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-text-primary">
          Ide seru buat liburan hemat berikutnya
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-text-secondary max-w-2xl">
          Pilih suasana liburan favoritmu, temukan destinasi ber-rating tinggi
          dengan tiket bersahabat, atau intip kota yang paling ramah kantong.
        </p>
      </div>

      {/* 1. Bento Grid Suasana Liburan */}
      <div>
        <h2 className="font-heading font-bold text-xl sm:text-2xl text-text-primary mb-4">
          Suasana Liburan Pilihan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {BENTO_MOODS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => applyFiltersAndExplore(card.filters)}
              className={`group relative rounded-2xl overflow-hidden text-left border border-border-subtle ${card.spanClass}`}
            >
              <img
                src={card.photo}
                alt={card.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, rgba(15, 23, 42, 0.78) 0%, rgba(15, 23, 42, 0.28) 55%, rgba(15, 23, 42, 0.08) 100%)',
                }}
              />
              <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-end">
                <h3 className="font-heading font-extrabold text-xl sm:text-2xl text-white">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-white/90 max-w-md">
                  {card.subtitle}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-heading font-bold text-white bg-cta px-3.5 py-1.5 rounded-full w-fit group-hover:bg-cta-hover transition-colors">
                  <span>Lihat pilihan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Visualisasi Surga Tersembunyi (Harga Tiket vs Rating) */}
      <div className="bg-bg-primary border border-border-subtle rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-peach text-primary font-heading font-semibold text-xs mb-2">
              <Compass className="w-3.5 h-3.5" />
              Rating Tinggi &amp; Hemat
            </span>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">
              Surga Tersembunyi
            </h2>
            <p className="mt-1 text-sm text-text-secondary max-w-xl">
              Perbandingan harga tiket masuk dan rating pengunjung. Klik titik
              mana saja untuk langsung melihat detail tempatnya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-text-primary">
              <span className="w-3 h-3 rounded-full bg-cta inline-block" />
              Surga Tersembunyi ({hiddenGems.length})
            </span>
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <span className="w-3 h-3 rounded-full bg-primary inline-block opacity-75" />
              Destinasi Lainnya ({otherSpots.length})
            </span>
          </div>
        </div>

        <div className="w-full h-[360px] sm:h-[420px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 20, bottom: 20, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="price"
                name="Harga Tiket"
                domain={[0, 150000]}
                tickFormatter={(v) =>
                  v === 0 ? 'Gratis' : `Rp${Math.round(v / 1000)}rb`
                }
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: 'Harga Tiket / Orang',
                  position: 'insideBottom',
                  offset: -10,
                  fill: '#475569',
                  fontSize: 12,
                }}
              />
              <YAxis
                type="number"
                dataKey="rating"
                name="Rating"
                domain={[3.8, 5.0]}
                tickFormatter={(v) => Number(v).toFixed(1)}
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: 'Rating',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#475569',
                  fontSize: 12,
                }}
              />
              <ZAxis range={[65, 65]} />
              <Tooltip content={<HiddenGemTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter
                name="Destinasi Lainnya"
                data={otherSpots}
                fill="#0F5C5C"
                fillOpacity={0.55}
                onClick={handlePointClick}
                className="cursor-pointer"
              />
              <Scatter
                name="Surga Tersembunyi"
                data={hiddenGems}
                fill="#C95B6B"
                fillOpacity={0.92}
                onClick={handlePointClick}
                className="cursor-pointer"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <SegmentChart />

      {/* 3. Daftar Kota Paling Ramah Kantong */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-text-primary inline-flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" />
              Kota Paling Ramah Kantong
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Perbandingan rata-rata tiket masuk dan porsi wisata hemat (≤
              Rp25.000) di 5 kota utama.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {cityBudgetRanking.map((item, idx) => {
            const getBudgetBadge = (avgPrice, rank) => {
              if (avgPrice <= 15000) {
                return {
                  label: `#${rank + 1} Sangat Hemat`,
                  cls: 'bg-badge text-primary',
                };
              }
              if (avgPrice <= 20000) {
                return {
                  label: `#${rank + 1} Hemat`,
                  cls: 'bg-badge text-primary',
                };
              }
              if (avgPrice <= 30000) {
                return {
                  label: `#${rank + 1} Terjangkau`,
                  cls: 'bg-bg-secondary text-text-primary border border-border-subtle',
                };
              }
              return {
                label: `#${rank + 1} Beragam`,
                cls: 'bg-peach text-text-primary',
              };
            };
            const badge = getBudgetBadge(item.avgPrice, idx);
            return (
            <article
              key={item.city}
              className="bg-bg-primary border border-border-subtle hover:border-primary rounded-2xl p-4 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-heading font-bold tabular-nums ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-text-secondary tabular-nums">
                    <MapPin className="w-3 h-3 text-primary" />
                    {item.count} spot
                  </span>
                </div>

                <h3 className="font-heading font-extrabold text-lg text-text-primary">
                  {item.city}
                </h3>

                <div className="mt-3 space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Rata-rata tiket</span>
                    <strong className="text-primary">
                      {formatPriceShort(item.avgPrice)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Spot gratis</span>
                    <strong className="text-text-primary">
                      {item.freeCount} tempat
                    </strong>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-text-secondary">Porsi hemat</span>
                      <strong className="text-primary">{item.budgetPct}%</strong>
                    </div>
                    <div className="h-2 w-full rounded-full bg-bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${item.budgetPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openCityPage(item.city)}
                className="mt-4 w-full py-2 rounded-full bg-bg-secondary hover:bg-primary hover:text-white text-primary font-heading font-semibold text-xs inline-flex items-center justify-center gap-1 transition-colors"
              >
                <span>Jelajahi {item.city}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
