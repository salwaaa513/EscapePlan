import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Plus,
  Trash2,
  Route,
  Wallet,
  Users,
  Bike,
  Car,
  Bus,
  Lightbulb,
  Navigation,
  Star,
  Sparkles,
  Check,
  Compass,
  Shuffle,
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { calculateHaversineKm, formatCategoryLabel } from '../utils/mlEngine';
import CostViewTabs from './CostViewTabs';
import DestinationPhoto from './DestinationPhoto';
import TripReceiptModal from './TripReceiptModal';

const PACKAGES = [
  {
    id: 'kantong_aman',
    label: 'Kantong Aman',
    desc: '3 tempat hemat, tiket ≤ Rp25rb',
    normalCls: 'bg-[#E3EFEA]/65 border-[#0F5C5C]/20 hover:border-[#0F5C5C]/50',
    activeCls: 'bg-[#E3EFEA] border-2 border-[#0F5C5C] ring-2 ring-[#0F5C5C]/20 shadow-md',
    checkCls: 'bg-[#0F5C5C] text-white',
  },
  {
    id: 'liburan_seimbang',
    label: 'Liburan Seimbang',
    desc: '4 tempat, campuran favorit & hemat',
    normalCls: 'bg-[#FDF2F4] border-[#C95B6B]/20 hover:border-[#C95B6B]/50',
    activeCls: 'bg-[#FCE7EB] border-2 border-[#C95B6B] ring-2 ring-[#C95B6B]/20 shadow-md',
    checkCls: 'bg-[#C95B6B] text-white',
  },
  {
    id: 'eksplorasi_penuh',
    label: 'Eksplorasi Penuh',
    desc: '6 tempat pilihan, rating terbaik',
    normalCls: 'bg-[#FDEEE4]/75 border-[#D97706]/20 hover:border-[#D97706]/50',
    activeCls: 'bg-[#FDEEE4] border-2 border-[#D97706] ring-2 ring-[#D97706]/20 shadow-md',
    checkCls: 'bg-[#D97706] text-white',
  },
  {
    id: 'rakit_sendiri',
    label: 'Rakit Sendiri',
    desc: 'Atur pilihan destinasi sesukamu',
    normalCls: 'bg-[#FAF7F2] border-slate-300/70 hover:border-slate-500/60',
    activeCls: 'bg-[#F1EFEA] border-2 border-slate-700 ring-2 ring-slate-500/20 shadow-md',
    checkCls: 'bg-slate-700 text-white',
  },
];

const TRANSPORT_OPTIONS = [
  { id: 'motor', label: 'Motor', ratePerKm: 2000, icon: Bike },
  { id: 'umum', label: 'Transportasi Umum', ratePerKm: 3500, icon: Bus },
  { id: 'mobil', label: 'Mobil', ratePerKm: 4500, icon: Car },
];

function formatRupiah(amount) {
  return `Rp${Math.round(Number(amount) || 0).toLocaleString('id-ID')}`;
}

function optimizeDayOrder(items) {
  if (items.length <= 2) return items;
  const remaining = [...items];
  const ordered = [remaining.shift()];

  while (remaining.length > 0) {
    const current = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < remaining.length; i += 1) {
      const dist = calculateHaversineKm(
        current.lat,
        current.lng,
        remaining[i].lat,
        remaining[i].lng
      );
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }

  return ordered;
}

export default function TripPlanner() {
  const {
    destinations,
    selectedDestinations,
    tripIds,
    dayCount,
    simulation,
    costSummary,
    filters,
    packageNotice,
    costView,
    dayPackages,
    dayCities,
    setDayCity,
    preferredCity,
    setIsReceiptModalOpen,
    applyQuickPackage,
    handleUpdateSimulation,
    handleRemoveTrip,
    handleClearTrip,
    addTripDay,
    removeTripDay,
    assignDestinationDay,
    reorderTripIds,
    openDrawer,
    navigateTo,
    setAddTargetDay,
    addTargetDay,
  } = useTrip();

  const [activeDay, setActiveDay] = useState(addTargetDay || 1);
  // Kembali ke Rencana Trip: tidak ada lagi hari tujuan khusus
  useEffect(() => {
    setAddTargetDay(null);
  }, [setAddTargetDay]);
  const [notice, setNotice] = useState('');
  const [variantSeed, setVariantSeed] = useState(0);

  const budget = Number(filters.totalBudget) || 0;
  const budgetLeft = budget - costSummary.ticketTotal;
  const safeActiveDay = Math.min(activeDay, Math.max(1, dayCount));
  const packageMsg = packageNotice && packageNotice.day === safeActiveDay ? packageNotice : null;
  const selectedPackage = dayPackages[safeActiveDay] || 'rakit_sendiri';
  const dayCity =
    dayCities[safeActiveDay] || preferredCity || filters.cities?.[0] || '';
  const groupSize = Math.max(1, Number(simulation.group_size) || 1);
  const transportMode = simulation.transport_mode || 'motor';
  const activeTransport =
    TRANSPORT_OPTIONS.find((t) => t.id === transportMode) ||
    TRANSPORT_OPTIONS[0];

  // Kelompokkan destinasi berdasarkan hari aktif
  const dayBuckets = useMemo(() => {
    const map = {};
    for (let d = 1; d <= dayCount; d += 1) {
      map[d] = [];
    }
    selectedDestinations.forEach((dest) => {
      const assigned = Math.min(Math.max(1, Number(dest.tripDay) || 1), dayCount);
      map[assigned].push(dest);
    });
    return map;
  }, [selectedDestinations, dayCount]);

  // Hitung estimasi jarak antar lokasi per hari dan total
  const dayMetrics = useMemo(() => {
    const result = {};
    let grandDistanceKm = 0;

    for (let d = 1; d <= dayCount; d += 1) {
      const items = dayBuckets[d] || [];
      const segments = [];
      let totalKm = 0;

      for (let i = 0; i < items.length; i += 1) {
        if (i === 0) {
          segments.push(0);
        } else {
          const dist = calculateHaversineKm(
            items[i - 1].lat,
            items[i - 1].lng,
            items[i].lat,
            items[i].lng
          );
          segments.push(dist);
          totalKm += dist;
        }
      }

      result[d] = { items, segments, totalKm };
      grandDistanceKm += totalKm;
    }

    return { byDay: result, grandDistanceKm };
  }, [dayBuckets, dayCount]);

  // Tips Hemat dinamis berdasarkan destinasi tersimpan
  const savingsTips = useMemo(() => {
    if (selectedDestinations.length === 0) {
      return {
        headline: 'Pilih destinasi pertamamu untuk melihat tips hemat.',
        savingsNote:
          'Gabungkan spot ikonik dengan wisata gratis agar patungan tetap ringan.',
        alternatives: [],
      };
    }

    const priceyItems = selectedDestinations
      .filter((d) => d.price > 50000)
      .sort((a, b) => b.price - a.price);

    if (priceyItems.length === 0) {
      const freeCount = selectedDestinations.filter((d) => d.price === 0).length;
      if (budget > 0 && budgetLeft < 0) {
        return {
          headline: 'Harga tiket masih di atas budget.',
          savingsNote:
            'Coba kurangi satu destinasi atau pilih tiket yang lebih murah.',
          alternatives: [],
        };
      }
      return {
        headline: 'Rencana perjalananmu sudah ramah kantong!',
        savingsNote:
          freeCount > 0
            ? `Ada ${freeCount} destinasi gratis dalam rencana ini. Kamu menghemat biaya tiket cukup banyak.`
            : 'Seluruh tiket destinasi berada di kisaran hemat (≤ Rp50.000/orang).',
        alternatives: [],
      };
    }

    const target = priceyItems[0];
    const alternatives = destinations
      .filter(
        (d) =>
          d.id !== target.id &&
          !tripIds.includes(d.id) &&
          d.city === target.city &&
          d.category === target.category &&
          d.price < target.price
      )
      .sort((a, b) => b.rating - a.rating || a.price - b.price)
      .slice(0, 2);

    return {
      headline: `Tiket ${target.name} cukup tinggi (${formatRupiah(target.price)}/orang).`,
      savingsNote:
        alternatives.length > 0
          ? `Coba pertimbangkan alternatif serupa di ${target.city} yang lebih hemat:`
          : `Aktifkan patungan ${groupSize > 1 ? `${groupSize} orang` : 'bersama teman'} agar ongkos perjalanan terasa jauh lebih ringan.`,
      alternatives,
      targetPrice: target.price,
    };
  }, [selectedDestinations, destinations, tripIds, groupSize, budget, budgetLeft]);

  const showToast = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2800);
  };

  const handleOptimizeActiveDay = () => {
    const activeItems = dayBuckets[safeActiveDay] || [];
    if (activeItems.length <= 2) {
      showToast('Tambahkan minimal 3 destinasi di hari ini untuk merapikan rute.');
      return;
    }
    const optimized = optimizeDayOrder(activeItems);
    reorderTripIds(optimized.map((item) => item.tripKey));
    showToast(`Rute Hari ${safeActiveDay} berhasil diurutkan berdasarkan jarak terdekat!`);
  };

  const activeDayData = dayMetrics.byDay[safeActiveDay] || {
    items: [],
    segments: [],
    totalKm: 0,
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header & Toast */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-badge text-primary font-heading font-semibold text-xs mb-2">
            <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.8} />
            Rencana Trip &amp; Kalkulator Patungan
          </span>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-text-primary">
            Susun jadwal liburanmu
          </h1>
          <p className="mt-1 text-sm text-text-secondary max-w-xl">
            Bagi destinasi ke beberapa hari, rapikan rute terdekat, cek patungan
            per orang, lalu unduh rencanamu sebagai PDF.
          </p>
        </div>

        {notice && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-badge border border-primary/20 text-primary font-heading font-semibold text-xs">
            <Check className="w-3.5 h-3.5" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {packageMsg && (
        <p role="status" className={`rounded-xl px-3 py-2 text-xs font-semibold ${packageMsg.over ? 'bg-peach text-cta-hover' : 'bg-badge text-primary'}`}>
          {packageMsg.text}
        </p>
      )}

      {/* 4 Pilihan Paket Cepat */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-text-secondary uppercase tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-cta" />
            <span>Rekomendasi Paket · Hari {safeActiveDay}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-primary border border-border-subtle text-xs font-heading font-semibold text-text-secondary">
            <span>Kota Hari {safeActiveDay}</span>
            <select
              value={dayCity}
              onChange={(e) => setDayCity(safeActiveDay, e.target.value)}
              aria-label={`Kota untuk Hari ${safeActiveDay}`}
              className="bg-transparent text-primary font-semibold focus:outline-none cursor-pointer"
            >
              {!dayCity && <option value="">Pilih kota</option>}
              {['Bandung', 'Yogyakarta', 'Jakarta', 'Semarang', 'Surabaya'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          {selectedPackage !== 'rakit_sendiri' && (
            <button
              type="button"
              onClick={() => {
                const nextSeed = variantSeed + 1;
                setVariantSeed(nextSeed);
                const done = applyQuickPackage(selectedPackage, {
                  day: safeActiveDay,
                  navigate: false,
                  variantSeed: nextSeed,
                });
                if (done) showToast('Rekomendasi paket berhasil diacak ulang!');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-primary border border-border-subtle hover:border-primary text-primary font-heading font-semibold text-xs transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak Ulang Rekomendasi</span>
            </button>
          )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PACKAGES.map((pkg) => {
            const isSelected = selectedPackage === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => {
                  if (applyQuickPackage(pkg.id, { navigate: false, day: safeActiveDay })) {
                    showToast(`Preferensi paket "${pkg.label}" diterapkan.`);
                  }
                }}
                className={`relative text-left p-4 rounded-2xl border transition-all duration-150 active:scale-[0.98] ${
                  isSelected
                    ? pkg.activeCls
                    : `${pkg.normalCls} opacity-85 hover:opacity-100`
                }`}
              >
                {isSelected && (
                  <span
                    className={`absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center ${pkg.checkCls}`}
                  >
                    <Check className="w-3 h-3" strokeWidth={2.5} />
                  </span>
                )}
                <p className="font-heading font-bold text-sm text-text-primary pr-6">
                  {pkg.label}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  {pkg.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Konten Utama 2 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kiri: Itinerary Multi-Hari */}
        <div className="lg:col-span-7 space-y-4">
          {/* Tab Hari + Tambah Hari */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-bg-primary border border-border-subtle rounded-2xl p-3">
            <div className="flex flex-wrap items-center gap-2">
              {Array.from({ length: dayCount }, (_, i) => i + 1).map((dayNum) => {
                const count = (dayBuckets[dayNum] || []).length;
                const isActive = safeActiveDay === dayNum;
                return (
                  <div key={dayNum} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => setActiveDay(dayNum)}
                      className={`px-3.5 py-2 rounded-full text-xs font-heading font-semibold border transition-colors tabular-nums ${
                        isActive
                          ? 'bg-primary text-white border-primary'
                          : 'bg-bg-secondary text-text-secondary border-border-subtle hover:border-primary hover:text-primary'
                      }`}
                    >
                      Hari {dayNum} ({count})
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  addTripDay();
                  setActiveDay(dayCount + 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-badge text-primary hover:bg-primary hover:text-white text-xs font-heading font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Hari</span>
              </button>
            </div>

            {dayCount > 1 && (
              <button
                type="button"
                onClick={() => {
                  removeTripDay(safeActiveDay);
                  setActiveDay(Math.max(1, safeActiveDay - 1));
                }}
                className="text-xs font-medium text-text-secondary hover:text-cta transition-colors"
              >
                Hapus Hari {safeActiveDay}
              </button>
            )}
          </div>

          {/* Bilah Aksi Hari Aktif */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="text-xs sm:text-sm text-text-secondary">
              <strong className="font-heading text-text-primary">
                Jadwal Hari {safeActiveDay}
              </strong>
              {' · '}
              <span className="tabular-nums">
                Estimasi jarak antar-lokasi:{' '}
                <strong className="text-primary">
                  {activeDayData.totalKm.toFixed(1)} km
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddTargetDay(safeActiveDay);
                  navigateTo('jelajah');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-bg-primary border border-border-subtle hover:border-primary text-primary font-heading font-semibold text-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah ke Hari {safeActiveDay}</span>
              </button>
              <button
                type="button"
                onClick={handleOptimizeActiveDay}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white font-heading font-semibold text-xs hover:opacity-90 transition-opacity"
              >
                <Route className="w-3.5 h-3.5" />
                <span>Rapikan Rute Terdekat</span>
              </button>

              {selectedDestinations.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearTrip}
                  className="px-3 py-2 rounded-full bg-bg-primary border border-border-subtle text-text-secondary hover:text-cta hover:border-cta font-heading font-semibold text-xs transition-colors"
                >
                  Kosongkan
                </button>
              )}
            </div>
          </div>

          {/* Daftar Destinasi di Hari Aktif */}
          {activeDayData.items.length === 0 ? (
            <div className="bg-bg-primary border border-border-subtle rounded-2xl p-10 text-center">
              <Compass
                className="w-10 h-10 text-primary mx-auto mb-3 opacity-80"
                strokeWidth={1.6}
              />
              <h3 className="font-heading font-bold text-base text-text-primary">
                Belum ada destinasi di Hari {safeActiveDay}
              </h3>
              <p className="mt-1 text-sm text-text-secondary max-w-sm mx-auto">
                {selectedDestinations.length > 0
                  ? 'Pindahkan destinasi dari hari lain atau tambahkan destinasi baru dari halaman Jelajah & Peta.'
                  : 'Jelajahi destinasi di peta lalu tekan tombol + untuk memasukkannya ke rencana trip.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setAddTargetDay(safeActiveDay);
                  navigateTo('jelajah');
                }}
                className="mt-5 px-5 py-2.5 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-sm transition-colors"
              >
                Tambah destinasi ke Hari {safeActiveDay}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeDayData.items.map((dest, idx) => {
                const segKm = activeDayData.segments[idx] || 0;
                return (
                  <div
                    key={dest.tripKey}
                    className="bg-bg-primary border border-border-subtle rounded-2xl p-3.5 transition-colors hover:border-primary/50"
                  >
                    {idx > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-primary font-semibold mb-2 pb-2 border-b border-dashed border-border-subtle tabular-nums">
                        <Navigation className="w-3 h-3" />
                        <span>
                          Estimasi jarak dari titik sebelumnya: {segKm.toFixed(1)} km
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-primary text-white font-heading font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => openDrawer(dest)}
                        className="w-16 h-16 rounded-xl overflow-hidden bg-badge shrink-0"
                      >
                        <DestinationPhoto
                          id={dest.id}
                          name={dest.name}
                          city={dest.city}
                          category={dest.category}
                          imageUrl={dest.image_url}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => openDrawer(dest)}
                          className="font-heading font-bold text-sm sm:text-base text-text-primary hover:text-primary text-left line-clamp-1 transition-colors"
                        >
                          {dest.name}
                        </button>
                        <p className="text-xs text-text-secondary line-clamp-1">
                          {dest.city} · {formatCategoryLabel(dest.category)}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                          <span className="font-heading font-bold text-primary">
                            {dest.price === 0
                              ? 'Gratis'
                              : formatRupiah(dest.price)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-text-primary font-semibold">
                            <Star className="w-3 h-3 text-cta fill-cta" />
                            {dest.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                        {dayCount > 1 && (
                          <select
                            aria-label={`Pindahkan ${dest.name} ke hari lain`}
                            value={safeActiveDay}
                            onChange={(e) => {
                              const nextDay = Number(e.target.value);
                              assignDestinationDay(dest.tripKey, nextDay);
                              showToast(
                                `${dest.name} dipindahkan ke Hari ${nextDay}.`
                              );
                            }}
                            className="h-8 px-2 rounded-lg bg-bg-secondary border border-border-subtle text-xs font-medium text-text-primary focus:outline-none focus:border-primary"
                          >
                            {Array.from({ length: dayCount }, (_, d) => d + 1).map(
                              (dayNum) => (
                                <option key={dayNum} value={dayNum}>
                                  Hari {dayNum}
                                </option>
                              )
                            )}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveTrip(dest.tripKey)}
                          aria-label={`Hapus ${dest.name}`}
                          className="w-8 h-8 rounded-full bg-bg-secondary hover:bg-peach text-text-secondary hover:text-cta flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kanan: Ringkasan Biaya, Patungan, Tips Hemat & Ringkasan */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          {/* Kartu Kalkulator Patungan */}
          <div className="bg-bg-primary border border-border-subtle rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-text-primary inline-flex items-center gap-2">
                <Wallet className="w-5 h-5 text-primary" />
                Ringkasan Biaya &amp; Patungan
              </h2>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-badge text-primary tabular-nums">
                {selectedDestinations.length} tempat
              </span>
            </div>

            <CostViewTabs />

            {/* Jumlah Orang */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary border border-border-subtle">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-text-primary">
                <Users className="w-4 h-4 text-primary" />
                Jumlah Orang
              </span>
              <div className="flex items-center gap-3 tabular-nums">
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSimulation({
                      ...simulation,
                      group_size: Math.max(1, groupSize - 1),
                    })
                  }
                  aria-label="Kurangi jumlah orang"
                  className="w-8 h-8 rounded-full bg-bg-primary border border-border-subtle text-primary font-bold hover:bg-badge"
                >
                  -
                </button>
                <span className="w-6 text-center font-heading font-bold text-base">
                  {groupSize}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSimulation({
                      ...simulation,
                      group_size: Math.min(50, groupSize + 1),
                    })
                  }
                  aria-label="Tambah jumlah orang"
                  className="w-8 h-8 rounded-full bg-bg-primary border border-border-subtle text-primary font-bold hover:bg-badge"
                >
                  +
                </button>
              </div>
            </div>

            {costView === 'total' && (
            <>
            {/* Pilihan Transportasi */}
            <div>
              <span className="block text-xs font-semibold text-text-secondary mb-2">
                Pilihan Transportasi
              </span>
              <div className="grid grid-cols-3 gap-2">
                {TRANSPORT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = transportMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleUpdateSimulation({
                          ...simulation,
                          enabled: true,
                          transport_mode: opt.id,
                          transport_rate_per_km: opt.ratePerKm,
                        })
                      }
                      className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition-colors ${
                        active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-bg-secondary text-text-secondary border-border-subtle hover:border-primary hover:text-primary'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[11px] font-heading font-semibold leading-tight">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Makan & Minum per orang per hari */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  Makan &amp; Minum / orang / hari
                </span>
                <span className="text-xs font-semibold text-primary tabular-nums">
                  {formatRupiah(costSummary.foodPerPersonPerDay)}
                </span>
              </div>
              <input
                type="number"
                min={0}
                step={5000}
                value={simulation.food_per_person_per_day ?? 25000}
                onChange={(e) =>
                  handleUpdateSimulation({
                    food_per_person_per_day: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-border-subtle bg-bg-secondary text-sm text-text-primary focus:outline-none focus:border-primary tabular-nums"
              />
            </div>

            {costSummary.hasMixedCitiesInDay && (
              <div className="mb-4 rounded-xl bg-peach px-3.5 py-2.5 text-xs text-text-primary leading-relaxed">
                Ada beberapa kota dalam satu hari yang sama. Sebaiknya pisahkan ke
                hari berbeda supaya rencananya lebih nyaman.
              </div>
            )}

            {/* Rincian Angka */}
            <div className="space-y-2.5 text-sm border-t border-border-subtle pt-4 tabular-nums">
              <div className="flex justify-between text-text-secondary">
                <span>Tiket Wisata ({groupSize} orang)</span>
                <span className="font-semibold text-text-primary">
                  {formatRupiah(costSummary.ticketTotal)}
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Estimasi Transport ({costSummary.vehicleLabel})</span>
                <span className="font-semibold text-text-primary">
                  {formatRupiah(costSummary.transportEstimate)}
                </span>
              </div>
              {costSummary.hasCityChange && (
                <p className="-mt-1 text-xs text-text-secondary leading-relaxed">
                  Sudah termasuk perjalanan antar kota ±{Math.round(costSummary.intercityKm)} km (
                  {formatRupiah(costSummary.intercityEstimate)}). Antar kota yang jauh biasanya
                  lebih nyaman naik kereta atau travel.
                </p>
              )}
              <div className="flex justify-between text-text-secondary">
                <span>Estimasi Parkir</span>
                <span className="font-semibold text-text-primary">
                  {formatRupiah(costSummary.parkingEstimate)}
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Estimasi Makan &amp; Minum</span>
                <span className="font-semibold text-text-primary">
                  {formatRupiah(costSummary.foodEstimate)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-dashed border-border-subtle">
                <span className="font-heading font-bold text-text-primary">
                  Total Keseluruhan
                </span>
                <span className="font-heading font-bold text-text-primary">
                  {formatRupiah(costSummary.grandTotal)}
                </span>
              </div>
            </div>

            {/* Patungan per Orang (Menonjol) */}
            <div className="rounded-2xl bg-badge p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-primary">
                  Patungan per Orang
                </p>
                <p className="text-[11px] text-text-secondary">
                  Perkiraan: tiket, transport &amp; parkir{costSummary.foodEstimate > 0 ? ', makan' : ''}
                </p>
              </div>
              <p className="font-heading font-extrabold text-2xl text-primary tabular-nums">
                {formatRupiah(costSummary.perPersonSplit)}
              </p>
            </div>

            </>
            )}

            {costView === 'tiket' && (
              <div className="space-y-2 text-sm tabular-nums">
                {selectedDestinations.map((dest) => (
                  <div key={dest.tripKey} className="flex justify-between gap-3 text-text-secondary">
                    <span className="line-clamp-1">{dest.name}</span>
                    <span className="font-semibold text-text-primary">
                      {dest.price === 0 ? 'Gratis' : formatRupiah(dest.price)}
                    </span>
                  </div>
                ))}
                <div className="rounded-2xl bg-badge p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-primary">Tiket per Orang</p>
                    <p className="text-[11px] text-text-secondary">
                      {groupSize} orang: {formatRupiah(costSummary.ticketTotal)}
                    </p>
                  </div>
                  <p className="font-heading font-extrabold text-2xl text-primary">
                    {formatRupiah(costSummary.ticketPerPerson)}
                  </p>
                </div>
                <p className="text-[11px] text-text-secondary">Harga tiket dari data awal, bisa sudah berubah.</p>
              </div>
            )}

            {costView === 'tiket' && (budget > 0 && selectedDestinations.length > 0 ? (
              <div>
                <div
                  className="h-2 rounded-full bg-peach overflow-hidden"
                  role="progressbar"
                  aria-label="Pemakaian budget tiket"
                  aria-valuemin={0}
                  aria-valuemax={budget}
                  aria-valuenow={Math.min(budget, costSummary.ticketTotal)}
                >
                  <div
                    className={`h-full rounded-full ${budgetLeft < 0 ? 'bg-cta' : 'bg-primary'}`}
                    style={{ width: `${Math.min(100, (costSummary.ticketTotal / budget) * 100)}%` }}
                  />
                </div>
                <p className={`mt-1.5 text-xs font-semibold ${budgetLeft < 0 ? 'text-cta-hover' : 'text-primary'}`}>
                  {budgetLeft < 0
                    ? `Lebih ${formatRupiah(-budgetLeft)} dari budget tiket ${formatRupiah(budget)}`
                    : `Sisa ${formatRupiah(budgetLeft)} dari budget tiket ${formatRupiah(budget)}`}
                </p>
              </div>
            ) : (
              budget === 0 && (
                <p className="text-xs text-text-secondary">
                  Isi Total Budget di beranda untuk melihat sisa budgetmu di sini.
                </p>
              )
            ))}

            {/* Tombol Selesaikan & Lihat Ringkasan — Dusty Coral-Rose #C95B6B */}
            <button
              type="button"
              onClick={() => {
                if (selectedDestinations.length === 0) {
                  showToast('Tambahkan minimal 1 destinasi terlebih dahulu.');
                  return;
                }
                setIsReceiptModalOpen(true);
              }}
              className="w-full h-12 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" strokeWidth={2.2} />
              <span>Selesaikan &amp; Lihat Ringkasan</span>
            </button>
          </div>

          {/* Kotak Tips Hemat (Soft Peach #FDEEE4) */}
          <div className="rounded-2xl bg-peach border border-cta/15 p-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-bg-primary text-cta flex items-center justify-center shrink-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm text-primary">
                  Tips Hemat
                </h3>
                <p className="text-xs font-semibold text-text-primary mt-0.5">
                  {savingsTips.headline}
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {savingsTips.savingsNote}
                </p>
              </div>
            </div>

            {savingsTips.alternatives.length > 0 && (
              <div className="space-y-2 pt-1">
                {savingsTips.alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => openDrawer(alt)}
                    className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl bg-bg-primary border border-border-subtle hover:border-primary transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-xs text-text-primary truncate">
                        {alt.name}
                      </p>
                      <p className="text-[11px] text-text-secondary tabular-nums">
                        {alt.price === 0 ? 'Gratis' : formatRupiah(alt.price)} ·
                        ★ {alt.rating.toFixed(1)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-heading font-bold text-primary bg-badge px-2.5 py-1 rounded-full tabular-nums">
                      Hemat {formatRupiah((savingsTips.targetPrice || 0) - alt.price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <TripReceiptModal />
    </section>
  );
}
