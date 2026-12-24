import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useTrip } from '../context/TripContext';

export default function ScrollToTopButton() {
  const { isDrawerOpen, isTripBarActive, isMascotModalOpen, isReceiptModalOpen } =
    useTrip();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 260);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isMascotFloatingVisible =
    !isDrawerOpen && !isTripBarActive && !isMascotModalOpen && !isReceiptModalOpen;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Kembali ke atas"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className={`fixed z-40 h-11 w-11 rounded-full bg-primary text-white shadow-lg border border-white/20 hover:bg-cta transition-colors flex items-center justify-center ${
            isTripBarActive
              ? 'right-5 sm:right-6 bottom-24'
              : isMascotFloatingVisible
                ? 'right-10 sm:right-12 bottom-[7.25rem] sm:bottom-[7.75rem]'
                : 'right-5 sm:right-6 bottom-6'
          }`}
        >
          <ArrowUp className="w-5 h-5" strokeWidth={2.2} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
