import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Compass,
  Check,
  Wallet,
  Scale,
  Sparkles,
  SlidersHorizontal,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { useTrip } from '../context/TripContext';

const CITIES = ['Bandung', 'Yogyakarta', 'Jakarta', 'Semarang', 'Surabaya'];

const QUICK_PACKAGES = [
  {
    id: 'kantong_aman',
    label: 'Kantong Aman',
    desc: '3 tempat hemat ≤ Rp25rb',
    icon: Wallet,
    normalCls: 'bg-[#E3EFEA]/65 border-[#0F5C5C]/20 hover:border-[#0F5C5C]/50',
    activeCls: 'bg-[#E3EFEA] border-2 border-[#0F5C5C] ring-2 ring-[#0F5C5C]/20 shadow-md',
    checkCls: 'bg-[#0F5C5C] text-white',
    iconCls: 'bg-[#0F5C5C]/10 text-[#0F5C5C]',
  },
  {
    id: 'liburan_seimbang',
    label: 'Liburan Seimbang',
    desc: '4 tempat, campuran hemat & favorit',
    icon: Scale,
    normalCls: 'bg-[#FDF2F4] border-[#C95B6B]/20 hover:border-[#C95B6B]/50',
    activeCls: 'bg-[#FCE7EB] border-2 border-[#C95B6B] ring-2 ring-[#C95B6B]/20 shadow-md',
    checkCls: 'bg-[#C95B6B] text-white',
    iconCls: 'bg-[#C95B6B]/10 text-[#C95B6B]',
  },
  {
    id: 'eksplorasi_penuh',
    label: 'Eksplorasi Penuh',
    desc: '6 tempat ikonik & rating top',
    icon: Sparkles,
    normalCls: 'bg-[#FDEEE4]/75 border-[#D97706]/20 hover:border-[#D97706]/50',
    activeCls: 'bg-[#FDEEE4] border-2 border-[#D97706] ring-2 ring-[#D97706]/20 shadow-md',
    checkCls: 'bg-[#D97706] text-white',
    iconCls: 'bg-[#D97706]/10 text-[#D97706]',
  },
  {
    id: 'rakit_sendiri',
    label: 'Atur Sendiri',
    desc: 'Bebas pilih semua filter',
    icon: SlidersHorizontal,
    normalCls: 'bg-[#FAF7F2] border-slate-300/70 hover:border-slate-500/60',
    activeCls: 'bg-[#F1EFEA] border-2 border-slate-700 ring-2 ring-slate-500/20 shadow-md',
    checkCls: 'bg-slate-700 text-white',
    iconCls: 'bg-slate-200 text-slate-700',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Bagaimana cara mulai merencanakan trip?',
    a: 'Kamu bisa langsung pilih Kota Tujuan dan Rekomendasi Paket di tab "Racik Paket" di samping, atau gunakan bilah pencarian di Beranda. Sistem akan otomatis menyiapkan 3 sampai 6 destinasi terbaik untukmu.',
  },
  {
    q: 'Apa bedanya Halaman Kota dan Jelajah & Peta?',
    a: 'Halaman Kota fokus mengeksplorasi satu kota tertentu lengkap dengan 3 spot unik dan filter cepat. Sedangkan Jelajah & Peta menampilkan peta interaktif 2D/3D lintas 5 kota sekaligus.',
  },
  {
    q: 'Bisa ganti destinasi dari paket otomatis?',
    a: 'Bisa banget! Di halaman Rencana Trip, kamu bisa klik tombol "Acak Ulang Rekomendasi", menghapus destinasi tertentu, atau menambah destinasi lain dari Jelajah & Peta.',
  },
  {
    q: 'Bagaimana cara mengatur jadwal per hari?',
    a: 'Di halaman Rencana Trip, klik "+ Tambah Hari" untuk membuat tab hari baru, lalu pindahkan destinasi ke hari yang diinginkan dan klik "Rapikan Rute Terdekat" agar urutan perjalanan efisien.',
  },
  {
    q: 'Cara hitung patungan, bensin, dan parkir?',
    a: 'Atur jumlah orang dan pilih moda transportasi (Motor, Mobil, atau Umum) di tab Total perjalanan pada Rencana Trip. Tab Tiket saja hanya menghitung harga tiket.',
  },
  {
    q: 'Bagaimana cara simpan rencana ke PDF?',
    a: 'Klik tombol "Selesaikan & Lihat Ringkasan" di halaman Rencana Trip. Pada modal struk yang muncul, kamu bisa menyalin teks ke WhatsApp atau klik "Unduh PDF".',
  },
  {
    q: 'Apakah draf tersimpan & harga tiket terbaru?',
    a: 'Semua pilihan destinasi, jumlah hari, dan simulasi patungan otomatis tersimpan di browser (localStorage). Harga tiket menggunakan data referensi 437 destinasi wisata Pulau Jawa.',
  },
];

export default function MascotWidget() {
  const {
    selectedDestinations,
    costSummary,
    filters,
    isMascotModalOpen,
    setIsMascotModalOpen,
    isReceiptModalOpen,
    isDrawerOpen,
    isTripBarActive,
    selectedPackage,
    applyQuickPackage,
    preferredCity,
  } = useTrip();

  const [dismissedMessage, setDismissedMessage] = useState('');
  const [activeTab, setActiveTab] = useState('racik');
  const [draftPackage, setDraftPackage] = useState(selectedPackage);
  const [draftCity, setDraftCity] = useState(preferredCity || 'Bandung');
  const [selectedFaqIdx, setSelectedFaqIdx] = useState(0);

  useEffect(() => {
    setDraftPackage(selectedPackage);
  }, [selectedPackage, isMascotModalOpen]);

  useEffect(() => {
    if (preferredCity) setDraftCity(preferredCity);
  }, [preferredCity, isMascotModalOpen]);

  const budget = Number(filters.totalBudget) || 0;
  const overBy =
    selectedDestinations.length > 0 && budget > 0 ? costSummary.ticketTotal - budget : 0;
  const shortMessage =
    overBy > 0
      ? `Tiket lewat budget Rp${overBy.toLocaleString('id-ID')}. Cek tips hemat, ya.`
      : '';
  // Balon hanya muncul sendiri untuk peringatan penting
  const isBubbleOpen = Boolean(shortMessage) && dismissedMessage !== shortMessage;

  // Sembunyikan maskot pojok kanan bawah saat Drawer, Floating Trip Bar, atau Pop-up Modal aktif
  const shouldHideFloating =
    isDrawerOpen || isTripBarActive || isMascotModalOpen || isReceiptModalOpen;

  const handleConfirmPackage = () => {
    applyQuickPackage(draftPackage, { targetCity: draftCity, navigate: true });
  };

  return (
    <>
      {/* Maskot Melayang Pojok Kanan Bawah */}
      {!shouldHideFloating && (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2 select-none">
          {isBubbleOpen && (
            <div className="relative max-w-[235px] bg-bg-primary border border-border-subtle rounded-2xl px-3.5 py-2.5 shadow-md text-xs text-text-primary leading-snug">
              <button
                type="button"
                onClick={() => setDismissedMessage(shortMessage)}
                aria-label="Tutup pesan maskot"
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-bg-secondary border border-border-subtle text-text-secondary hover:text-primary flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
              <p className="font-medium">{shortMessage}</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsMascotModalOpen(true)}
            aria-label="Buka asisten liburan EscapePlan"
            className="group relative flex items-center justify-center focus:outline-none"
          >
            <img
              src="/images/mascot.png"
              alt="Maskot Asisten Liburan EscapePlan"
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-md transition-transform duration-200 group-hover:scale-105"
            />
          </button>
        </div>
      )}

      {/* Pop-up Modal Tengah + Layar Meredup + 2 Tab */}
      <AnimatePresence>
        {isMascotModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mascot-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={() => setIsMascotModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 26, stiffness: 340 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl rounded-3xl bg-bg-primary border border-border-subtle p-6 sm:p-7 shadow-xl max-h-[92vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setIsMascotModalOpen(false)}
                aria-label="Tutup modal asisten"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-bg-secondary hover:bg-badge text-primary flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </button>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {/* Maskot Besar */}
                <div className="shrink-0 flex flex-col items-center">
                  <img
                    src="/images/mascot.png"
                    alt="Maskot EscapePlan"
                    className="w-28 h-28 sm:w-36 sm:h-36 object-contain drop-shadow-md"
                  />
                </div>

                {/* Konten Modal */}
                <div className="flex-1 w-full">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-badge text-primary font-heading font-semibold text-xs mb-2">
                    <Compass className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Asisten Liburan
                  </span>

                  <h2
                    id="mascot-modal-title"
                    className="font-heading font-extrabold text-2xl sm:text-3xl text-primary"
                  >
                    Hii, Sobat Escape!
                  </h2>

                  {/* Segmented Tab Switcher */}
                  <div className="mt-3 inline-flex p-1 rounded-full bg-bg-secondary border border-border-subtle">
                    <button
                      type="button"
                      onClick={() => setActiveTab('racik')}
                      className={`px-4 py-1.5 rounded-full text-xs font-heading font-bold transition-colors ${
                        activeTab === 'racik'
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-text-secondary hover:text-primary'
                      }`}
                    >
                      Racik Paket
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tanya')}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-heading font-bold transition-colors ${
                        activeTab === 'tanya'
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-text-secondary hover:text-primary'
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Tanya &amp; Panduan</span>
                    </button>
                  </div>

                  {activeTab === 'racik' ? (
                    <>
                      <div className="mt-4">
                        <p className="text-xs font-semibold text-text-secondary mb-2">
                          Kota Tujuan
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {CITIES.map((city) => {
                            const active = draftCity === city;
                            return (
                              <button
                                key={city}
                                type="button"
                                onClick={() => setDraftCity(city)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                  active
                                    ? 'bg-primary text-white border-primary'
                                    : 'bg-bg-primary text-text-primary border-border-subtle hover:border-primary'
                                }`}
                              >
                                {city}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {QUICK_PACKAGES.map((pkg) => {
                          const Icon = pkg.icon;
                          const isActive = draftPackage === pkg.id;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              onClick={() => setDraftPackage(pkg.id)}
                              className={`relative text-left px-3.5 py-3 rounded-2xl border transition-all duration-150 active:scale-[0.98] ${
                                isActive
                                  ? pkg.activeCls
                                  : `${pkg.normalCls} opacity-85 hover:opacity-100`
                              }`}
                            >
                              {isActive && (
                                <span
                                  className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center ${pkg.checkCls}`}
                                >
                                  <Check className="w-3 h-3" strokeWidth={2.5} />
                                </span>
                              )}
                              <div className="flex items-start gap-2.5 pr-6">
                                <span
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${pkg.iconCls}`}
                                >
                                  <Icon className="w-4 h-4" strokeWidth={2} />
                                </span>
                                <div>
                                  <p className="font-heading font-bold text-xs sm:text-sm text-text-primary">
                                    {pkg.label}
                                  </p>
                                  <p className="text-[11px] mt-0.5 text-text-secondary">
                                    {pkg.desc}
                                  </p>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={handleConfirmPackage}
                          className="px-6 py-3 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
                        >
                          <span>Yuk, Mulai Petualangan!</span>
                          <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {/* Balon Jawaban Singkat */}
                      <div className="rounded-2xl bg-badge border border-primary/15 p-3.5 text-xs text-text-primary leading-relaxed">
                        <p className="font-heading font-bold text-primary mb-1">
                          {FAQ_ITEMS[selectedFaqIdx]?.q}
                        </p>
                        <p>{FAQ_ITEMS[selectedFaqIdx]?.a}</p>
                      </div>

                      {/* Daftar 7 Pertanyaan Siap Klik */}
                      <div className="max-h-[260px] overflow-y-auto space-y-1.5 pr-1">
                        {FAQ_ITEMS.map((item, idx) => {
                          const isSelected = selectedFaqIdx === idx;
                          return (
                            <button
                              key={item.q}
                              type="button"
                              onClick={() => setSelectedFaqIdx(idx)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                                isSelected
                                  ? 'bg-primary text-white border-primary font-semibold'
                                  : 'bg-bg-secondary text-text-primary border-border-subtle hover:border-primary'
                              }`}
                            >
                              {item.q}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
