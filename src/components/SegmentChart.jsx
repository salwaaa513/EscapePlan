import { useMemo, useState } from 'react';
import { useTrip } from '../context/TripContext';
import { SEGMENTS } from '../utils/segments';
import { formatRupiah } from '../utils/priceFilter';

export default function SegmentChart() {
  const { destinations, openDrawer } = useTrip();
  const [active, setActive] = useState(null);

  const groups = useMemo(
    () =>
      Object.entries(SEGMENTS)
        .map(([id, info]) => ({
          id: Number(id),
          ...info,
          items: destinations
            .filter((d) => d.cluster_id === Number(id))
            .sort((a, b) => b.rating - a.rating),
        }))
        .sort((a, b) => b.items.length - a.items.length),
    [destinations]
  );
  const max = Math.max(1, ...groups.map((g) => g.items.length));

  return (
    <div className="bg-bg-primary border border-border-subtle rounded-3xl p-5 sm:p-7 space-y-4">
      <div>
        <h2 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">Pilih gaya liburanmu</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Jumlah tempat per gaya dari {destinations.length} tempat di 5 kota. Klik untuk melihat tempatnya.
        </p>
      </div>
      <ul className="space-y-1">
        {groups.map((g) => (
          <li key={g.id}>
            <button
              type="button"
              aria-expanded={active === g.id}
              onClick={() => setActive(active === g.id ? null : g.id)}
              className={`w-full flex items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-bg-secondary ${
                active === g.id ? 'bg-bg-secondary' : ''
              }`}
            >
              <span className="w-2/5 sm:w-1/3">
                <span className="block font-heading font-bold text-sm text-text-primary">{g.name}</span>
                <span className="block text-[11px] text-text-secondary">{g.note}</span>
              </span>
              <span className="flex-1">
                <span className="block h-3 rounded-full bg-primary" style={{ width: `${(g.items.length / max) * 100}%` }} />
              </span>
              <span className="w-8 text-right text-xs font-semibold tabular-nums">{g.items.length}</span>
            </button>
            {active === g.id && (
              <div className="px-2 pb-3 pt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.slice(0, 6).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => openDrawer(d)}
                    className="text-left rounded-xl border border-border-subtle hover:border-primary px-3 py-2 transition-colors"
                  >
                    <span className="block text-sm font-semibold text-text-primary">{d.name}</span>
                    <span className="block text-[11px] text-text-secondary">
                      {d.city}, {d.price === 0 ? 'Gratis' : formatRupiah(d.price)}, rating {d.rating.toFixed(1)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
