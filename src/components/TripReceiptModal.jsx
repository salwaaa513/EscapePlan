import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  X,
} from 'lucide-react';
import CostViewTabs from './CostViewTabs';
import { buildTripPdf } from '../utils/tripPdf';
import { useTrip } from '../context/TripContext';
import { formatCategoryLabel } from '../utils/mlEngine';
import DestinationPhoto from './DestinationPhoto';

function formatRupiah(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return 'Gratis';
  return `Rp${num.toLocaleString('id-ID')}`;
}

const PACKAGE_LABELS = {
  kantong_aman: 'Kantong Aman',
  liburan_seimbang: 'Liburan Seimbang',
  eksplorasi_penuh: 'Eksplorasi Penuh',
  rakit_sendiri: 'Rakit Sendiri',
};

const TRANSPORT_LABELS = {
  motor: 'Motor',
  mobil: 'Mobil',
  umum: 'Transportasi Umum',
};

export default function TripReceiptModal() {
  const {
    isReceiptModalOpen,
    setIsReceiptModalOpen,
    selectedDestinations,
    dayCount,
    simulation,
    costSummary,
    filters,
    costView,
    selectedPackage,
  } = useTrip();

  const [copied, setCopied] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const groupedByDay = useMemo(() => {
    const map = new Map();
    for (let d = 1; d <= Math.max(1, dayCount); d += 1) {
      map.set(d, []);
    }
    selectedDestinations.forEach((dest) => {
      const d = dest.tripDay || 1;
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(dest);
    });
    return Array.from(map.entries()).filter(([, items]) => items.length > 0);
  }, [selectedDestinations, dayCount]);

  const uniqueCities = useMemo(() => {
    const set = new Set(selectedDestinations.map((d) => d.city).filter(Boolean));
    return Array.from(set);
  }, [selectedDestinations]);

  const groupSize = Math.max(1, Number(simulation.group_size) || 1);
  const mode = simulation.transport_mode || 'motor';
  const packageLabel = PACKAGE_LABELS[selectedPackage] || 'Rakit Sendiri';
  const budget = Number(filters.totalBudget) || 0;
  const isWithinBudget = costSummary.ticketTotal <= budget;
  const ticketOnly = costView === 'tiket';

  const citySummary =
    uniqueCities.length === 0
      ? 'Belum ada kota'
      : uniqueCities.length <= 2
      ? uniqueCities.join(' & ')
      : `${uniqueCities[0]} +${uniqueCities.length - 1} kota`;

  const handleCopyWhatsApp = async () => {
    const lines = [
      `*Rencana Liburan EscapePlan*`,
      `Paket: ${packageLabel} · ${groupSize} orang`,
      `Kota: ${citySummary} · ${groupedByDay.length || 1} hari · ${selectedDestinations.length} destinasi`,
      '',
    ];

    groupedByDay.forEach(([day, items]) => {
      if (dayCount > 1) {
        lines.push(`*Hari ${day}:*`);
      }
      items.forEach((dest, idx) => {
        lines.push(
          `${idx + 1}. ${dest.name} (${dest.city}) - ${formatRupiah(dest.price)}`
        );
      });
      lines.push('');
    });

    if (ticketOnly) {
      lines.push(`*Total Tiket: ${formatRupiah(costSummary.ticketTotal)}*`);
      lines.push(`*Tiket per Orang: ${formatRupiah(costSummary.ticketPerPerson)}*`);
    } else {
      lines.push(
        `Transportasi: ${TRANSPORT_LABELS[mode] || 'Motor'} (${costSummary.vehicleLabel}) · ${costSummary.effectiveDist.toFixed(1)} km`
      );
      lines.push(`Tiket Wisata: ${formatRupiah(costSummary.ticketTotal)}`);
      lines.push(`Estimasi Transport: ${formatRupiah(costSummary.transportEstimate)}`);
      lines.push(`Estimasi Parkir: ${formatRupiah(costSummary.parkingEstimate)}`);
      lines.push(`Estimasi Makan & Minum: ${formatRupiah(costSummary.foodEstimate)}`);
      lines.push(`*Total Keseluruhan: ${formatRupiah(costSummary.grandTotal)}*`);
      lines.push(`*Patungan per Orang: ${formatRupiah(costSummary.perPersonSplit)}*`);
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  };

  const handleDownloadPdf = () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      buildTripPdf({
        title: 'Rencana Liburan EscapePlan',
        subtitle: `${citySummary}, ${groupedByDay.length || 1} hari, ${selectedDestinations.length} destinasi`,
        packageLabel,
        groupSize,
        days: groupedByDay.map(([day, items]) => ({
          label: dayCount > 1 ? `Hari ${day}` : '',
          items: items.map((dest) => ({
            name: dest.name,
            detail: `${dest.city}, ${formatCategoryLabel(dest.category)}`,
            price: formatRupiah(dest.price),
          })),
        })),
        transport: ticketOnly ? '' : `${TRANSPORT_LABELS[mode] || 'Motor'} (${costSummary.vehicleLabel})`,
        distance: ticketOnly ? '' : `${costSummary.effectiveDist.toFixed(1)} km`,
        costs: ticketOnly
          ? []
          : [
              [`Tiket wisata (${groupSize} orang)`, formatRupiah(costSummary.ticketTotal)],
              ['Estimasi transport', formatRupiah(costSummary.transportEstimate)],
              ['Estimasi parkir', formatRupiah(costSummary.parkingEstimate)],
              ['Estimasi makan dan minum', formatRupiah(costSummary.foodEstimate)],
            ],
        totalLabel: ticketOnly ? 'Total tiket' : 'Total keseluruhan',
        total: formatRupiah(ticketOnly ? costSummary.ticketTotal : costSummary.grandTotal),
        perPersonLabel: ticketOnly ? 'Tiket per orang' : 'Patungan per orang',
        perPerson: formatRupiah(ticketOnly ? costSummary.ticketPerPerson : costSummary.perPersonSplit),
        note: ticketOnly ? 'Harga tiket bisa sudah berubah.' : 'Biaya dan jarak adalah perkiraan.',
      }).save('Rencana-Trip-EscapePlan.pdf');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <AnimatePresence>
      {isReceiptModalOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          onClick={() => setIsReceiptModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-3xl bg-bg-primary shadow-2xl border border-border-subtle"
          >
        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={() => setIsReceiptModalOpen(false)}
          aria-label="Tutup ringkasan struk"
          className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={2.2} />
        </button>

        {/* Isi ringkasan */}
        <div className="bg-bg-primary">
          {/* Header Deep Ocean Teal (#0F5C5C) */}
          <div className="relative overflow-hidden bg-primary text-white px-6 pt-6 pb-7">
            {/* Motif Kontur SVG Tipis Transparan */}
            <svg
              aria-hidden="true"
              viewBox="0 0 480 180"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-15"
              preserveAspectRatio="none"
            >
              <path
                d="M-20,40 Q120,10 240,55 T500,35"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <path
                d="M-20,85 Q140,55 260,100 T500,80"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <path
                d="M-20,130 Q150,100 280,145 T500,125"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
            </svg>

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2 pr-8">
                <div className="inline-flex items-center gap-2">
                  <img
                    src="/images/escapeplan-logo.jpeg"
                    alt="EscapePlan"
                    className="h-8 w-8 rounded-lg object-contain bg-white p-0.5"
                  />
                  <span className="font-heading font-extrabold text-sm tracking-wide">
                    EscapePlan
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-white font-heading font-semibold text-[11px] tabular-nums">
                  {packageLabel} · {groupSize} orang
                </span>
              </div>

              <h2
                id="receipt-modal-title"
                className="mt-4 text-white font-heading font-extrabold text-xl sm:text-2xl leading-tight"
              >
                Rencana Liburanmu Siap!
              </h2>
              <p className="mt-1 text-xs text-white/85 tabular-nums">
                {citySummary} · {groupedByDay.length || 1} hari ·{' '}
                {selectedDestinations.length} destinasi
              </p>
            </div>
          </div>

          {/* Ticket Notch Divider */}
          <div className="relative flex items-center justify-between bg-bg-primary">
            <span className="w-4 h-8 rounded-r-full bg-slate-900/20 -ml-0.5" />
            <div className="flex-1 border-t-2 border-dashed border-border-subtle mx-2" />
            <span className="w-4 h-8 rounded-l-full bg-slate-900/20 -mr-0.5" />
          </div>

          {/* Daftar Destinasi per Hari */}
          <div className="px-6 py-4 space-y-4">
            {groupedByDay.map(([day, items]) => (
              <div key={day} className="space-y-2.5">
                {dayCount > 1 && (
                  <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-primary">
                    Hari {day}
                  </p>
                )}
                <div className="space-y-2">
                  {items.map((dest, idx) => (
                    <div
                      key={dest.tripKey}
                      className="flex items-center gap-3 py-1.5"
                    >
                      <span className="w-6 h-6 rounded-full bg-primary text-white font-heading font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-badge shrink-0">
                        <DestinationPhoto
                          id={dest.id}
                          name={dest.name}
                          city={dest.city}
                          category={dest.category}
                          imageUrl={dest.image_url}
                          className="w-10 h-10 object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-heading font-bold text-xs text-text-primary line-clamp-1">
                          {dest.name}
                        </p>
                        <p className="text-[11px] text-text-secondary line-clamp-1">
                          {dest.city} · {formatCategoryLabel(dest.category)}
                        </p>
                      </div>
                      <span className="font-heading font-bold text-xs text-primary tabular-nums shrink-0">
                        {formatRupiah(dest.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <CostViewTabs />

            {!ticketOnly && (
            /* Strip Info Jarak & Transportasi */
            <div className="rounded-xl bg-badge px-3.5 py-2.5 flex items-center justify-between text-xs text-primary font-medium tabular-nums">
              <span>
                {TRANSPORT_LABELS[mode] || 'Motor'} ({costSummary.vehicleLabel})
              </span>
              <span className="font-heading font-bold">
                {costSummary.effectiveDist.toFixed(1)} km
              </span>
            </div>

            )}

            {/* Rincian Biaya & Patungan */}
            <div className="rounded-2xl bg-bg-secondary border border-border-subtle p-4 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-text-secondary">
                <span>Tiket Wisata ({groupSize} orang)</span>
                <span className="font-semibold text-text-primary">
                  {formatRupiah(costSummary.ticketTotal)}
                </span>
              </div>
              {!ticketOnly && (
                <>
              <div className="flex justify-between text-text-secondary">
                <span>Estimasi Transport ({costSummary.vehicleLabel})</span>
                <span className="font-semibold text-text-primary">
                  {formatRupiah(costSummary.transportEstimate)}
                </span>
              </div>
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
                </>
              )}
              <div className="flex justify-between pt-2 border-t border-dashed border-border-subtle font-heading font-bold text-text-primary text-sm">
                <span>{ticketOnly ? 'Total Tiket' : 'Total Keseluruhan'}</span>
                <span>{formatRupiah(ticketOnly ? costSummary.ticketTotal : costSummary.grandTotal)}</span>
              </div>
            </div>

            {/* Sorotan Total Patungan per Orang */}
            <div className="rounded-2xl bg-peach p-4 flex items-center justify-between gap-3">
              <div>
                {budget > 0 && (
                <span
                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-heading font-bold mb-1 ${
                    isWithinBudget
                      ? 'bg-badge text-primary'
                      : 'bg-bg-primary text-cta border border-cta/20'
                  }`}
                >
                  {isWithinBudget ? 'Masuk Anggaran' : 'Melebihi Anggaran'}
                </span>
                )}
                <p className="text-xs font-semibold text-text-primary">
                  {ticketOnly ? 'Tiket per Orang' : 'Total Patungan per Orang'}
                </p>
              </div>
              <p className="font-heading font-extrabold text-2xl text-primary tabular-nums">
                {formatRupiah(ticketOnly ? costSummary.ticketPerPerson : costSummary.perPersonSplit)}
              </p>
            </div>
          </div>

          {/* Tepi Bawah Bergerigi Halus (Scallop) */}
          <div
            aria-hidden="true"
            className="h-3 w-full"
            style={{
              backgroundImage:
                'radial-gradient(circle at 8px 12px, #FAF7F2 6px, transparent 6.5px)',
              backgroundSize: '16px 12px',
              backgroundRepeat: 'repeat-x',
            }}
          />
        </div>

        {/* Footer Struk  */}
        <div
          className="px-6 py-4 bg-bg-secondary border-t border-border-subtle flex flex-wrap items-center justify-between gap-3"
        >
          {/* Barcode Dekoratif Mini */}
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              width="44"
              height="22"
              viewBox="0 0 44 22"
              className="text-primary/70"
            >
              <rect x="0" y="0" width="2" height="22" fill="currentColor" />
              <rect x="4" y="0" width="1" height="22" fill="currentColor" />
              <rect x="7" y="0" width="3" height="22" fill="currentColor" />
              <rect x="12" y="0" width="1" height="22" fill="currentColor" />
              <rect x="15" y="0" width="2" height="22" fill="currentColor" />
              <rect x="19" y="0" width="4" height="22" fill="currentColor" />
              <rect x="25" y="0" width="1" height="22" fill="currentColor" />
              <rect x="28" y="0" width="2" height="22" fill="currentColor" />
              <rect x="32" y="0" width="3" height="22" fill="currentColor" />
              <rect x="37" y="0" width="1" height="22" fill="currentColor" />
              <rect x="40" y="0" width="2" height="22" fill="currentColor" />
            </svg>
            <span className="text-[10px] font-heading font-bold tracking-wider text-text-secondary">
              ESCAPEPLAN · 2026
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="h-10 px-3.5 rounded-full border border-primary text-primary hover:bg-badge font-heading font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin ke WhatsApp</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="h-10 px-4 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingPdf ? 'Menyiapkan...' : 'Unduh PDF'}</span>
            </button>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
