/**
 * Kurasi foto HD terverifikasi (Wikimedia Commons & Wikipedia Indonesia)
 * - Hero 5 kota & fallback suasana kategori: lebar 1280px (standar bucket Wikimedia).
 * - Destinasi utama & sorotan 3 lingkaran: lebar 960px (tajam >= 800px & valid HTTP 200).
 * Catatan: Wikimedia CDN menolak ukuran non-bucket seperti 800px (HTTP 400),
 * sehingga fungsi upgrade otomatis mengarahkan ke 960px (kartu) atau 1280px (hero).
 */

export const BANNED_PHOTO_TOKENS = [
  'map',
  'peta',
  'locator',
  'lokasi',
  'logo',
  'flag',
  'lambang',
  'coat_of_arms',
  'toilet',
  'portrait',
  '.svg',
  '.pdf',
  'tropenmuseum',
  'collectie',
  'kitlv',
  'street_sign',
  'admiralty',
];

const BANNED_REGEX =
  /\b(map|peta|locator|lokasi|logo|flag|lambang|coat[_ ]of[_ ]arms|toilet|wc|restroom|portrait|selfie|poster|flyer|brochure|ticket|tiket|qr|screenshot|diagram|chart|emblem|seal|icon|stamp|plakat|prasasti|denah|sketsa|floorplan|tropenmuseum|collectie|kitlv|street[_ ]sign|admiralty)\b|\.(svg|pdf|tif|tiff|djvu|gif|ogv|webm)(\?|$)/i;

/**
 * 5 Foto Hero Lanskap Kota & Marquee Beranda (>= 1280px)
 */
export const CITY_HERO_PHOTOS = {
  Bandung:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Gedung_Sate_Oktober_2024_-_Rahmatdenas.jpg/1280px-Gedung_Sate_Oktober_2024_-_Rahmatdenas.jpg',
  Yogyakarta:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/A_Good_Morning_in_Prambanan_Temple.jpg/1280px-A_Good_Morning_in_Prambanan_Temple.jpg',
  Jakarta:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Busway_in_Bundaran_HI.jpg/1280px-Busway_in_Bundaran_HI.jpg',
  Semarang:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Lawang_sewu_semarang.jpg/1280px-Lawang_sewu_semarang.jpg',
  Surabaya:
    'https://upload.wikimedia.org/wikipedia/commons/3/3e/Tugu_Pahlawan_Surabaya.jpg',
};

/**
 * Kurasi Foto HD Spot Utama (Top 20 Rating Tertinggi + Sorotan Kota + Kasus Spesifik).
 * Tidak ada pool foto landmark fallback per kategori: destinasi tanpa foto valid
 * menampilkan Editorial Card minimalis di DestinationPhoto.jsx.
 */
export const CURATED_DESTINATION_PHOTOS = {
  // Kasus spesifik yang diperbaiki
  'Kota Lama Semarang':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Exterior_of_Blenduk_Church%2C_Semarang%2C_2014-06-18.jpg/960px-Exterior_of_Blenduk_Church%2C_Semarang%2C_2014-06-18.jpg',
  'Taman Srigunting':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Kota_Lama_Semarang_%287%29.jpg/960px-Kota_Lama_Semarang_%287%29.jpg',
  'Masjid Agung Ungaran':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Masjid_Agung_Semarang.jpg/960px-Masjid_Agung_Semarang.jpg',
  'Masjid Daarut Tauhiid Bandung':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Al-furqon_mosque_%28Indonesia_University_of_Education%29_-_panoramio.jpg/960px-Al-furqon_mosque_%28Indonesia_University_of_Education%29_-_panoramio.jpg',
  'Wisata Kuliner Pecenongan':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Pecenongan.jpg/960px-Pecenongan.jpg',
  'Desa Wisata Sungai Code Jogja Kota':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Cod%C3%A9_River%2C_Yogyakarta%2C_Java%2C_Indonesia%2C_20220816_1704_8522.jpg/960px-Cod%C3%A9_River%2C_Yogyakarta%2C_Java%2C_Indonesia%2C_20220816_1704_8522.jpg',
  'Kauman Pakualaman Yogyakarta':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Beksan_Puri_Melati_Gagrak_Pakualaman_02.jpg/960px-Beksan_Puri_Melati_Gagrak_Pakualaman_02.jpg',

  // Top 20 Rating Tertinggi & Spot Ikonik 5 Kota
  'Freedom Library':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Bagian_Depan_Perpustakaan_Nasional_Republik_Indonesia.jpg/960px-Bagian_Depan_Perpustakaan_Nasional_Republik_Indonesia.jpg',
  'Gereja Katedral':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Cathedral_of_Jakarta_-_exterior_%282025%29_-_img_08.jpg/960px-Cathedral_of_Jakarta_-_exterior_%282025%29_-_img_08.jpg',
  'Galeri Indonesia Kaya':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Inside_of_Grand_Indonesia.jpg/960px-Inside_of_Grand_Indonesia.jpg',
  'Grand Indonesia Mall':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Inside_of_Grand_Indonesia.jpg/960px-Inside_of_Grand_Indonesia.jpg',
  'Kawasan Malioboro':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Malioboro_Street%2C_Yogyakarta.JPG/960px-Malioboro_Street%2C_Yogyakarta.JPG',
  'Masjid Nasional Al-Akbar':
    'https://thumb.wikimedia.org/wikipedia/id/thumb/9/95/Masjid_Nasional_Al-Akbar_Surabaya_2016.jpg/960px-Masjid_Nasional_Al-Akbar_Surabaya_2016.jpg',
  'Gereja Katedral Santo Petrus Bandung':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Tampak_Luar_Katedral_Bandung_%28Agustus_2026%29_01.jpg/960px-Tampak_Luar_Katedral_Bandung_%28Agustus_2026%29_01.jpg',
  'Gereja Tiberias Indonesia Bandung':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Bandung_-_Bandung_Cathedral_-_other_structures_%282025%29_-_img_02.jpg/960px-Bandung_-_Bandung_Cathedral_-_other_structures_%282025%29_-_img_02.jpg',
  'Masjid Agung Trans Studio Bandung':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Masjid_Raya_Bandung_dan_Alun-alun_Bandung_%28potrait%29.jpg/960px-Masjid_Raya_Bandung_dan_Alun-alun_Bandung_%28potrait%29.jpg',
  'Masjid Salman ITB':
    'https://thumb.wikimedia.org/wikipedia/id/thumb/4/4f/Masjid_Salman_ITB.jpg/960px-Masjid_Salman_ITB.jpg',
  'Kebun Tanaman Obat Sari Alam':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Bogor_Botanical_Entrance_2018.jpg/960px-Bogor_Botanical_Entrance_2018.jpg',
  'Gunung Lalakon':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Burangrang_Tangkuban_Parahu_Pacet_2022.jpg/960px-Burangrang_Tangkuban_Parahu_Pacet_2022.jpg',
  'Gua Maria Kerep Ambarawa':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/Gua_Maria_Kerep_Ambarawa.jpg/960px-Gua_Maria_Kerep_Ambarawa.jpg',
  'Gereja Perawan Maria Tak Berdosa Surabaya':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Inner_view_Kelsapa_Surabaya.jpg/960px-Inner_view_Kelsapa_Surabaya.jpg',
  'Pulau Pelangi':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Pantai_Pulau_Pelangi.jpg/960px-Pantai_Pulau_Pelangi.jpg',
  'Masjid Istiqlal':
    'https://thumb.wikimedia.org/wikipedia/id/thumb/2/25/Masjid_Istiqlal_-_Panoramio.jpg/960px-Masjid_Istiqlal_-_Panoramio.jpg',
  'Tugu Muda Semarang':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Tugu_Muda_Landscape.jpg/960px-Tugu_Muda_Landscape.jpg',
  'Tugu Pal Putih Jogja':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Jogja_-_Tugu_Monument_%282025%29_-_img_06.jpg/960px-Jogja_-_Tugu_Monument_%282025%29_-_img_06.jpg',
  'Nol Kilometer Jl.Malioboro':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Gedung_Agung_Istana_Yogyakarta_%282025%29_-_IMG_01.jpg/960px-Gedung_Agung_Istana_Yogyakarta_%282025%29_-_IMG_01.jpg',
  'Monumen Tugu Pahlawan':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Tugu_Pahlawan_Surabaya.jpg/960px-Tugu_Pahlawan_Surabaya.jpg',
  'Masjid Muhammad Cheng Hoo':
    'https://upload.wikimedia.org/wikipedia/commons/1/1d/Cheng_ho.jpg',
  'Balai Kota Surabaya':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Surabaya_City_Hall_by_Yamin_Nathaniel.jpg/960px-Surabaya_City_Hall_by_Yamin_Nathaniel.jpg',
  'Lawang Sewu':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Lawang_sewu_semarang.jpg/960px-Lawang_sewu_semarang.jpg',
  'Jalan Braga':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Buildings_and_Plaques_in_Braga_Street%2C_Bandung%2C_Indonesia%2C_June_2024_001.jpg/960px-Buildings_and_Plaques_in_Braga_Street%2C_Bandung%2C_Indonesia%2C_June_2024_001.jpg',
  'Candi Prambanan':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/A_Good_Morning_in_Prambanan_Temple.jpg/960px-A_Good_Morning_in_Prambanan_Temple.jpg',
  'Monumen Nasional':
    'https://thumb.wikimedia.org/wikipedia/id/thumb/b/b1/Merdeka_Square_Monas_02.jpg/960px-Merdeka_Square_Monas_02.jpg',
};

const CURATED_LOOKUP = new Map(
  Object.entries(CURATED_DESTINATION_PHOTOS).map(([k, v]) => [k.toLowerCase(), v])
);

export function getCityHeroPhoto(city) {
  if (!city) return null;
  return CITY_HERO_PHOTOS[city] || null;
}

export function getCuratedDestinationPhoto(name) {
  if (!name) return null;
  return CURATED_LOOKUP.get(String(name).trim().toLowerCase()) || null;
}

/**
 * Filter runtime anti-peta, anti-logo, anti-svg/pdf, dan anti-arsip hitam-putih.
 */
export function isValidPhotoUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const clean = url.split('?')[0].trim();
  if (!/^https?:\/\//i.test(clean)) return false;
  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    decoded = clean;
  }
  const lower = decoded.toLowerCase();
  if (BANNED_PHOTO_TOKENS.some((tok) => lower.includes(tok))) return false;
  if (BANNED_REGEX.test(decoded)) return false;
  return true;
}

/**
 * Menaikkan ukuran thumbnail Wikimedia otomatis ke bucket standar:
 * - kartu: 960px (tajam >= 800px)
 * - hero: 1280px
 */
export function upgradeWikimediaWidth(url, targetWidth = 960) {
  if (!url || typeof url !== 'string') return '';
  const clean = url.split('?')[0].trim();
  if (
    !(clean.includes('upload.wikimedia.org') || clean.includes('thumb.wikimedia.org')) ||
    !clean.includes('/thumb/')
  ) {
    return clean;
  }
  const bucket = targetWidth >= 1200 ? 1280 : 960;
  return clean.replace(/\/(\d+)px-([^/]+)$/, (match, widthStr, filename) => {
    const current = Number(widthStr);
    if (!Number.isFinite(current) || current >= bucket) return match;
    return `/${bucket}px-${filename}`;
  });
}
