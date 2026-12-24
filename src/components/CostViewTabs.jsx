import { useTrip } from '../context/TripContext';

const VIEWS = [
  { id: 'tiket', label: 'Tiket saja' },
  { id: 'total', label: 'Total perjalanan' },
];

export default function CostViewTabs() {
  const { costView, setCostView } = useTrip();
  return (
    <div role="group" aria-label="Jenis ringkasan" className="flex gap-1 p-1 rounded-full bg-bg-secondary border border-border-subtle">
      {VIEWS.map((view) => (
        <button
          key={view.id}
          type="button"
          aria-pressed={costView === view.id}
          onClick={() => setCostView(view.id)}
          className={`flex-1 py-2 rounded-full text-xs font-heading font-semibold transition-colors ${
            costView === view.id ? 'bg-primary text-white' : 'text-text-secondary hover:text-primary'
          }`}
        >
          {view.label}
        </button>
      ))}
    </div>
  );
}
