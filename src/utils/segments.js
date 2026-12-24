import { formatRupiah } from './priceFilter';

// Nama gaya liburan untuk tiap cluster_id (hasil model)
export const SEGMENTS = {
  3: { name: 'Taman Rekreasi', note: 'Tiket sekitar Rp25rb' },
  5: { name: 'Museum & Sejarah', note: 'Tiket sekitar Rp10rb' },
  1: { name: 'Alam Dekat Kota', note: 'Sekitar 10 km dari pusat' },
  6: { name: 'Ikon Bersejarah', note: 'Gratis, dekat pusat kota' },
  0: { name: 'Jalan Santai', note: 'Gratis: ibadah, belanja, alam' },
  7: { name: 'Taman Kota', note: 'Gratis, dekat pusat kota' },
  4: { name: 'Pantai & Bahari', note: 'Sekitar 42 km dari pusat' },
  2: { name: 'Kabur ke Alam', note: 'Sekitar 32 km dari pusat' },
};

export function matchReason(dest, cap = null) {
  const parts = [];
  if (dest.price === 0) parts.push('tiket gratis');
  else if (cap !== null && dest.price <= cap) parts.push(`tiket ${formatRupiah(dest.price)} masih di bawah budgetmu`);
  if (dest.distance_km < 5) parts.push(`${dest.distance_km.toFixed(1).replace('.', ',')} km dari pusat kota`);
  if (dest.rating >= 4.5) parts.push(`rating ${dest.rating.toFixed(1).replace('.', ',')}`);
  if (parts.length === 0) parts.push(`masuk gaya ${SEGMENTS[dest.cluster_id]?.name || 'liburan ini'}`);
  return `Cocok karena: ${parts.join(', ')}`;
}
