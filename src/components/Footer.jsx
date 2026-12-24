import { useState } from 'react';
import { Info, X } from 'lucide-react';
import { useTrip } from '../context/TripContext';

const CITIES = ['Bandung', 'Yogyakarta', 'Jakarta', 'Semarang', 'Surabaya'];

const NAV_LINKS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'jelajah', label: 'Jelajah & Peta' },
  { id: 'rencana', label: 'Rencana Trip' },
  { id: 'inspirasi', label: 'Inspirasi' },
];

export default function Footer() {
  const { isTripBarActive, navigateTo, openCityPage } = useTrip();
  const [aboutOpen, setAboutOpen] = useState(false);

  return (
    <>
      <footer
        className={`bg-[#0B3F3F] text-white border-t border-white/15 transition-all ${
          isTripBarActive ? 'pb-24 sm:pb-24' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {/* Kolom 1: Brand & Tagline */}
            <div className="space-y-3.5">
              <div className="inline-flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center rounded-xl bg-white p-1 shadow-sm">
                  <img
                    src="/images/escapeplan-logo.jpeg"
                    alt="EscapePlan"
                    className="h-8 w-8 rounded-lg object-contain bg-white p-0.5"
                  />
                </span>
                <span className="font-heading font-extrabold text-xl tracking-tight text-white">
                  EscapePlan
                </span>
              </div>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Platform perencanaan liburan cerdas lintas 5 kota utama di Pulau
                Jawa — lengkap dengan estimasi biaya &amp; patungan otomatis.
              </p>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-heading font-semibold text-[#FAF7F2]">
                437+ Destinasi · 5 Kota
              </span>
            </div>

            {/* Kolom 2: Navigasi Utama */}
            <div>
              <h3 className="font-heading font-bold text-sm text-[#FAF7F2] mb-3.5">
                Navigasi Utama
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-white/80">
                {NAV_LINKS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className="hover:text-white hover:underline underline-offset-4 transition-colors"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom 3: Eksplorasi Kota */}
            <div>
              <h3 className="font-heading font-bold text-sm text-[#FAF7F2] mb-3.5">
                Eksplorasi Kota
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-white/80">
                {CITIES.map((city) => (
                  <li key={city}>
                    <button
                      type="button"
                      onClick={() => openCityPage(city)}
                      className="hover:text-white hover:underline underline-offset-4 transition-colors"
                    >
                      {city}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom 4: Tentang & Fitur */}
            <div className="space-y-3">
              <h3 className="font-heading font-bold text-sm text-[#FAF7F2]">
                Tentang &amp; Fitur
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-white/80">
                <li>Peta Interaktif 2D &amp; Globe 3D</li>
                <li>Estimasi Transport, Parkir &amp; Makan</li>
                <li>Struk Rencana Trip &amp; Unduh PDF</li>
              </ul>
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-heading font-semibold text-white transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Tentang EscapePlan</span>
              </button>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-10 pt-5 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
            <p>© 2026 EscapePlan · Dibuat untuk eksplorasi Pulau Jawa</p>
          </div>
        </div>
      </footer>

      {/* Modal Tentang EscapePlan */}
      {aboutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-escapeplan-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          onClick={() => setAboutOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-bg-primary border border-border-subtle p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-badge text-primary font-heading font-semibold text-[11px] mb-1.5">
                  Metodologi &amp; Sumber Data
                </span>
                <h2
                  id="about-escapeplan-title"
                  className="font-heading font-bold text-lg text-primary"
                >
                  Tentang EscapePlan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                aria-label="Tutup informasi"
                className="w-8 h-8 rounded-full bg-bg-secondary hover:bg-badge text-primary flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-text-secondary leading-relaxed">
              <p>
                EscapePlan menggunakan dataset pariwisata Indonesia berisi{' '}
                <strong className="text-text-primary">437 destinasi</strong> di
                5 kota besar Pulau Jawa:{' '}
                <strong className="text-text-primary">Jakarta (84)</strong>,{' '}
                <strong className="text-text-primary">Bandung (124)</strong>,{' '}
                <strong className="text-text-primary">Yogyakarta (126)</strong>,{' '}
                <strong className="text-text-primary">Semarang (57)</strong>, dan{' '}
                <strong className="text-text-primary">Surabaya (46)</strong>.
              </p>
              <p>
                Pengelompokan kesamaan tempat dilakukan secara otomatis
                menggunakan metode{' '}
                <strong className="text-text-primary">
                  K-Means Clustering (k = 8)
                </strong>{' '}
                berdasarkan transformasi logaritmik harga tiket, jarak dari
                pusat kota, dan kategori destinasi dengan tingkat stabilitas{' '}
                <strong className="text-text-primary">ARI 93,1%</strong> agar
                rekomendasi tetap relevan dan seimbang.
              </p>
              <p>
                Perhitungan estimasi jarak antar-lokasi dihitung secara lokal
                langsung di browser berdasarkan koordinat geografis menggunakan
                rumus <strong className="text-text-primary">Haversine</strong>{' '}
                tanpa server backend terpisah.
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                className="px-5 py-2 rounded-full bg-primary text-white font-heading font-semibold text-xs sm:text-sm hover:opacity-90"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
