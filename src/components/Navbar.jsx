import { useState } from 'react';
import { Menu, X, ArrowRight } from 'lucide-react';
import { startPlanning } from '../utils/startPlanning';
import { useTrip } from '../context/TripContext';

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'jelajah', label: 'Jelajah & Peta' },
  { id: 'rencana', label: 'Rencana Trip' },
  { id: 'inspirasi', label: 'Inspirasi' },
];

export default function Navbar() {
  const { activePage, navigateTo, tripIds } = useTrip();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectPage = (pageId) => {
    setMobileMenuOpen(false);
    navigateTo(pageId);
  };

  return (
    <header className="sticky top-0 z-50 px-4 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-6xl mx-auto bg-bg-primary border border-border-subtle rounded-full px-4 sm:px-6 h-14 flex items-center justify-between shadow-sm">
        {/* Kiri: Logo Kompas + EscapePlan */}
        <button
          type="button"
          onClick={() => handleSelectPage('beranda')}
          className="flex items-center gap-2.5 shrink-0 focus:outline-none"
        >
          <img
            src="/images/escapeplan-logo.jpeg"
            alt="EscapePlan"
            className="h-8 w-8 rounded-lg object-contain"
          />
          <span className="font-heading font-extrabold text-lg tracking-tight text-primary whitespace-nowrap">
            EscapePlan
          </span>
        </button>

        {/* Tengah: 4 Menu Sejajar */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                className={`relative py-1 text-sm whitespace-nowrap transition-colors focus:outline-none ${
                  isActive
                    ? 'text-primary font-semibold'
                    : 'font-medium text-text-secondary hover:text-primary'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {item.label}
                  {item.id === 'rencana' && tripIds.length > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-badge text-primary text-[10px] font-bold tabular-nums">
                      {tripIds.length}
                    </span>
                  )}
                </span>
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Kanan: Tombol CTA Dusty Coral-Rose + Hamburger Mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => startPlanning(navigateTo)}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-xs sm:text-sm whitespace-nowrap transition-colors"
          >
            <span>Mulai Rencanakan</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-full border border-border-subtle text-primary hover:bg-badge transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Dropdown Navigasi Mobile */}
      {mobileMenuOpen && (
        <div className="pointer-events-auto md:hidden mt-2 max-w-6xl mx-auto bg-bg-primary border border-border-subtle rounded-2xl p-3 shadow-sm">
          <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                    isActive
                      ? 'bg-badge text-primary font-semibold'
                      : 'font-medium text-text-secondary hover:bg-bg-secondary hover:text-primary'
                  }`}
                >
                  {item.label}
                  {item.id === 'rencana' && tripIds.length > 0
                    ? ` (${tripIds.length})`
                    : ''}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                startPlanning(navigateTo);
              }}
              className="mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-sm transition-colors"
            >
              <span>Mulai Rencanakan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
