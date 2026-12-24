import { ArrowRight, MapPin } from 'lucide-react';
import { useTrip } from '../context/TripContext';

function formatRupiah(amount) {
  return `Rp${Math.round(Number(amount) || 0).toLocaleString('id-ID')}`;
}

export default function FloatingTripBar() {
  const { isTripBarActive, selectedDestinations, navigateTo } = useTrip();

  if (!isTripBarActive) return null;

  const totalTicketPerPerson = selectedDestinations.reduce(
    (sum, item) => sum + (Number(item.price) || 0),
    0
  );

  return (
    <div
      role="region"
      aria-label="Ringkasan rencana trip tersimpan"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-primary text-white rounded-full px-4 sm:px-6 py-2.5 sm:py-3 shadow-lg border border-white/15 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4 text-white" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="font-heading font-bold text-xs sm:text-sm truncate tabular-nums">
            {selectedDestinations.length} Destinasi Tersimpan
          </p>
          <p className="text-[11px] text-white/85 truncate tabular-nums">
            Est. tiket{' '}
            {totalTicketPerPerson === 0
              ? 'Gratis'
              : `${formatRupiah(totalTicketPerPerson)}/orang`}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigateTo('rencana')}
        className="shrink-0 inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-xs sm:text-sm whitespace-nowrap transition-colors"
      >
        <span>Lihat Rencana Trip</span>
        <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
      </button>
    </div>
  );
}
