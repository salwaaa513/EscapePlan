import { useTrip } from '../context/TripContext';

export default function PackageConfirmDialog() {
  const { pendingPackage, resolvePendingPackage, selectedDestinations } = useTrip();
  if (!pendingPackage) return null;

  const names = selectedDestinations.map((d) => d.name);
  const listed = names.slice(0, 3).join(', ') + (names.length > 3 ? `, dan ${names.length - 3} lainnya` : '');
  const outline =
    'px-4 py-2.5 rounded-full bg-bg-primary border border-border-subtle hover:border-primary text-primary font-heading font-semibold text-xs transition-colors';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="package-confirm-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
      onClick={() => resolvePendingPackage('cancel')}
      onKeyDown={(e) => e.key === 'Escape' && resolvePendingPackage('cancel')}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-bg-primary border border-border-subtle p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="package-confirm-title" className="font-heading font-extrabold text-lg text-primary">
          Ganti rencana dengan paket {pendingPackage.label}?
        </h2>
        <p className="mt-2 text-sm text-text-secondary">
          {names.length} tempat yang kamu simpan akan diganti: {listed}.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus className={outline} onClick={() => resolvePendingPackage('cancel')}>
            Batal
          </button>
          <button type="button" className={outline} onClick={() => resolvePendingPackage('merge')}>
            Gabungkan
          </button>
          <button
            type="button"
            className="px-4 py-2.5 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-xs transition-colors"
            onClick={() => resolvePendingPackage('replace')}
          >
            Ganti rencana
          </button>
        </div>
      </div>
    </div>
  );
}
