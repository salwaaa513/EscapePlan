import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  X,
  MapPin,
  Star,
  Navigation,
  Clock,
  Wallet,
  Plus,
  Check,
} from 'lucide-react';
import { matchReason } from '../utils/segments';
import { budgetCap } from '../utils/priceFilter';
import { useTrip } from '../context/TripContext';
import { formatCategoryLabel } from '../utils/mlEngine';
import DestinationPhoto from './DestinationPhoto';

function formatPriceShort(price) {
  if (!price || price === 0) return 'Gratis';
  return `Rp${Number(price).toLocaleString('id-ID')}`;
}

function estimateVisitDuration(category) {
  switch (category) {
    case 'Taman Hiburan':
      return '3–5 jam';
    case 'Bahari':
      return '2–4 jam';
    case 'Cagar Alam':
      return '2–3 jam';
    case 'Budaya':
      return '1–2 jam';
    case 'Pusat Perbelanjaan':
      return '1–3 jam';
    case 'Tempat Ibadah':
      return '1 jam';
    default:
      return '1–2 jam';
  }
}

function createPinIcon() {
  return L.divIcon({
    className: '',
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 32 42" style="display:block;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.35));">
      <path d="M16 2C8.82 2 3 7.82 3 15c0 9.75 13 25 13 25s13-15.25 13-25c0-7.18-5.82-13-13-13z" fill="#C95B6B" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="16" cy="15" r="5" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [30, 40],
    iconAnchor: [15, 40],
  });
}

function MiniMapSync({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
      map.setView([lat, lng], 13, { animate: false });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [map, lat, lng]);
  return null;
}

export default function DestinationDrawer() {
  const {
    drawerDestination,
    closeDrawer,
    openDrawer,
    destinations,
    isInTrip,
    handleToggleTrip,
    filters,
    simulation,
  } = useTrip();

  const scrollBodyRef = useRef(null);
  const pinIcon = useMemo(() => createPinIcon(), []);

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [drawerDestination]);

  useEffect(() => {
    if (!drawerDestination) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerDestination, closeDrawer]);

  const similarPlaces = useMemo(() => {
    if (!drawerDestination) return [];
    const targetCluster =
      drawerDestination.cluster ?? drawerDestination.cluster_id;
    return destinations
      .filter((d) => {
        if (d.id === drawerDestination.id) return false;
        const dCluster = d.cluster ?? d.cluster_id;
        return dCluster === targetCluster;
      })
      .sort((a, b) => {
        const sameCityA = a.city === drawerDestination.city ? 1 : 0;
        const sameCityB = b.city === drawerDestination.city ? 1 : 0;
        if (sameCityA !== sameCityB) return sameCityB - sameCityA;
        return b.rating - a.rating;
      })
      .slice(0, 4);
  }, [drawerDestination, destinations]);

  const isSaved = drawerDestination
    ? isInTrip(drawerDestination.id)
    : false;
  const cleanDescription = drawerDestination
    ? String(drawerDestination.description || '')
        .replace(/\\r\\n/g, '\n')
        .replace(/\\n/g, '\n')
        .trim()
    : '';

  return (
    <AnimatePresence>
      {drawerDestination && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Meredup Lembut */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeDrawer}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />

          {/* Panel Geser Kanan */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-dest-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-lg h-full bg-bg-primary border-l border-border-subtle flex flex-col shadow-xl"
          >
        {/* Tombol Tutup Melayang di Atas Foto */}
        <button
          type="button"
          onClick={closeDrawer}
          aria-label="Tutup detail destinasi"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-bg-primary border border-border-subtle text-primary hover:bg-badge flex items-center justify-center shadow-sm transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={2.2} />
        </button>

        {/* Konten Scrollable */}
        <div ref={scrollBodyRef} className="flex-1 overflow-y-auto">
          {/* Foto Header */}
          <div className="relative h-56 sm:h-64 w-full bg-badge overflow-hidden">
            <DestinationPhoto
              id={drawerDestination.id}
              name={drawerDestination.name}
              city={drawerDestination.city}
              category={drawerDestination.category}
              imageUrl={drawerDestination.image_url}
              variant="hero"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Judul & Badge */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-badge text-primary font-heading font-semibold text-xs">
                  {formatCategoryLabel(drawerDestination.category)}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-peach text-primary font-heading font-semibold text-xs">
                  <MapPin className="w-3 h-3" strokeWidth={1.75} />
                  {drawerDestination.city}
                </span>
              </div>
              <h2
                id="drawer-dest-title"
                className="font-heading font-extrabold text-2xl text-text-primary leading-tight"
              >
                {drawerDestination.name}
              </h2>
            </div>

            <p className="rounded-xl bg-badge px-3 py-2 text-xs font-semibold text-primary">
              {matchReason(drawerDestination, budgetCap(filters.totalBudget, simulation.group_size))}
            </p>

            {/* 4 Kotak Info Utama */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-bg-secondary border border-border-subtle rounded-2xl p-3.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                  <Wallet className="w-3.5 h-3.5 text-primary" />
                  Harga Tiket
                </span>
                <p className="mt-1 font-heading font-bold text-sm sm:text-base text-primary tabular-nums">
                  {formatPriceShort(drawerDestination.price)}
                </p>
              </div>

              <div className="bg-bg-secondary border border-border-subtle rounded-2xl p-3.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                  <Star className="w-3.5 h-3.5 text-cta fill-cta" />
                  Rating
                </span>
                <p className="mt-1 font-heading font-bold text-sm sm:text-base text-text-primary tabular-nums">
                  {drawerDestination.rating.toFixed(1)} / 5.0
                </p>
              </div>

              <div className="bg-bg-secondary border border-border-subtle rounded-2xl p-3.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                  <Navigation className="w-3.5 h-3.5 text-primary" />
                  Jarak dari Pusat
                </span>
                <p className="mt-1 font-heading font-bold text-sm sm:text-base text-text-primary tabular-nums">
                  {drawerDestination.distance_km.toFixed(1)} km
                </p>
              </div>

              <div className="bg-bg-secondary border border-border-subtle rounded-2xl p-3.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  Estimasi Kunjungan
                </span>
                <p className="mt-1 font-heading font-bold text-sm sm:text-base text-text-primary">
                  {estimateVisitDuration(drawerDestination.category)}
                </p>
              </div>
            </div>

            {/* Deskripsi Bersih */}
            <div>
              <h3 className="font-heading font-bold text-sm text-text-primary mb-2">
                Tentang Destinasi
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                {cleanDescription ||
                  `Destinasi ${formatCategoryLabel(drawerDestination.category).toLowerCase()} di ${drawerDestination.city} yang cocok masuk daftar kunjungan liburanmu.`}
              </p>
            </div>

            {/* Peta Mini Leaflet */}
            <div>
              <h3 className="font-heading font-bold text-sm text-text-primary mb-2">
                Lokasi di Peta
              </h3>
              <div className="h-44 w-full rounded-2xl overflow-hidden border border-border-subtle bg-badge">
                <MapContainer
                  key={drawerDestination.id}
                  center={[drawerDestination.lat, drawerDestination.lng]}
                  zoom={13}
                  scrollWheelZoom={false}
                  className="w-full h-full"
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MiniMapSync
                    lat={drawerDestination.lat}
                    lng={drawerDestination.lng}
                  />
                  <Marker
                    position={[drawerDestination.lat, drawerDestination.lng]}
                    icon={pinIcon}
                  />
                </MapContainer>
              </div>
            </div>

            {/* Tempat Serupa di Sekitarnya */}
            {similarPlaces.length > 0 && (
              <div>
                <h3 className="font-heading font-bold text-sm text-text-primary mb-3">
                  Tempat Serupa di Sekitarnya
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {similarPlaces.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openDrawer(item)}
                      className="group text-left bg-bg-secondary border border-border-subtle hover:border-primary rounded-2xl p-2 transition-colors"
                    >
                      <div className="h-20 w-full rounded-xl overflow-hidden bg-badge">
                        <DestinationPhoto
                          id={item.id}
                          name={item.name}
                          city={item.city}
                          category={item.category}
                          imageUrl={item.image_url}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-2 font-heading font-bold text-xs text-text-primary line-clamp-1">
                        {item.name}
                      </p>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-text-secondary tabular-nums">
                        <span className="truncate">{item.city}</span>
                        <span className="font-semibold text-primary shrink-0 ml-1">
                          {formatPriceShort(item.price)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tombol Utama Simpan ke Rencana Trip */}
        <div className="p-4 sm:p-5 bg-bg-primary border-t border-border-subtle">
          <button
            type="button"
            onClick={() => handleToggleTrip(drawerDestination)}
            className={`w-full h-12 rounded-full font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
              isSaved
                ? 'bg-primary text-white hover:opacity-95'
                : 'bg-cta hover:bg-cta-hover text-white'
            }`}
          >
            {isSaved ? (
              <>
                <Check className="w-4 h-4" strokeWidth={2.2} />
                <span>Tersimpan di Trip</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" strokeWidth={2.2} />
                <span>Simpan ke Rencana Trip</span>
              </>
            )}
          </button>
        </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
