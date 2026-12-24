// Buka beranda lalu geser ke kotak pencarian
export function startPlanning(navigateTo) {
  const show = (form, behavior) => {
    form.scrollIntoView({ behavior, block: 'center' });
    form.querySelector('select, input')?.focus({ preventScroll: true });
  };
  const current = document.getElementById('cari-liburan');
  if (current) return show(current, 'smooth');

  navigateTo('beranda');
  // Beranda baru muncul setelah animasi pindah halaman selesai. Guliran halus
  // terpotong saat halaman masih tersusun, jadi di sini langsung dipindahkan.
  let tries = 0;
  const timer = window.setInterval(() => {
    const form = document.getElementById('cari-liburan');
    tries += 1;
    if (form || tries > 30) window.clearInterval(timer);
    if (form) window.setTimeout(() => show(form, 'instant'), 450);
  }, 100);
  return undefined;
}
