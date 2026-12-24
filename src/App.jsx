import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import CityPage from './components/CityPage';
import ExplorePage from './components/ExplorePage';
import TripPlanner from './components/TripPlanner';
import InspirationPage from './components/InspirationPage';
import Footer from './components/Footer';
import MascotWidget from './components/MascotWidget';
import DestinationDrawer from './components/DestinationDrawer';
import PackageConfirmDialog from './components/PackageConfirmDialog';
import FloatingTripBar from './components/FloatingTripBar';
import ScrollToTopButton from './components/ScrollToTopButton';
import { useTrip } from './context/TripContext';

export default function App() {
  const { activePage, activeCityPage, featuredDestForCity } = useTrip();
  const [routeProgressKey, setRouteProgressKey] = useState(0);

  useEffect(() => {
    setRouteProgressKey((k) => k + 1);
  }, [activePage, activeCityPage]);

  const pageKey = activeCityPage ? `city-${activeCityPage}` : activePage;

  return (
    <div className="min-h-screen flex flex-col bg-warm-contour text-text-primary overflow-x-clip">
      {/* Top Route Progress Bar */}
      <motion.div
        key={`progress-${routeProgressKey}`}
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 0.7, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: '0% 50%' }}
        className="fixed top-0 left-0 right-0 h-[2.5px] z-[60] bg-gradient-to-r from-primary via-cta to-primary pointer-events-none"
      />

      <Navbar />

      <main className="flex-1">
        <AnimatePresence
          mode="wait"
          onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}
        >
          <motion.div
            key={pageKey}
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(3px)' }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeCityPage ? (
              <CityPage
                city={activeCityPage}
                featuredDest={featuredDestForCity}
              />
            ) : (
              <>
                {activePage === 'beranda' && <HomePage />}
                {activePage === 'jelajah' && <ExplorePage />}
                {activePage === 'rencana' && <TripPlanner />}
                {activePage === 'inspirasi' && <InspirationPage />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <FloatingTripBar />
      <DestinationDrawer />
      <PackageConfirmDialog />
      <MascotWidget />
      <ScrollToTopButton />
    </div>
  );
}
