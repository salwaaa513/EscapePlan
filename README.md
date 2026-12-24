# EscapePlan

Sistem rekomendasi destinasi wisata di Indonesia berbasis machine learning: 437 tempat di Jakarta, Bandung, Yogyakarta, Semarang, dan Surabaya.

**Link aplikasi:** https://escapeplan-eta.vercel.app

## Fitur
- Pencarian berdasarkan kota, kategori, budget tiket, dan jarak dari pusat kota
- Peta interaktif dan globe 3D
- Pengelompokan wisata ke 8 gaya liburan (K-Means, k = 8)
- Rencana trip, ringkasan tiket atau total perjalanan, unduh PDF, salin ke WhatsApp

## Cara menjalankan
Butuh Node.js 18 atau lebih baru.

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal. Untuk versi produksi: `npm run build`.

## Teknologi
React, Vite, Tailwind CSS, Leaflet, Recharts, jsPDF.

## Data dan model
- Dataset: Kaggle `aprabowo/indonesia-tourism-destination`
- Pelatihan dan evaluasi model: `notebook/EscapePlan_Tahap3_Model_Training_Evaluasi.ipynb`
- Data yang dipakai web: `public/data/destinations.json`
- Parameter model: `src/data/kmeans_model.json`

Harga tiket mengikuti dataset dan bisa berbeda di lokasi. Biaya transport dan makan adalah perkiraan.
