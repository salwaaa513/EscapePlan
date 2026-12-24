# Implementation Plan Documentation (IPD) — EscapePlan

Rencana implementasi dibagi menjadi 7 fase terstruktur agar pengembangan berjalan cepat, terukur, dan siap dipresentasikan.

## Fase 1: Ekspor Data & Artefak ML dari Colab (Hari 1)
* Menambahkan sel ekspor di akhir notebook Tahap 3 untuk menyimpan `destinations.json` (437 destinasi + label klaster akhir).
* Mengekspor parameter `StandardScaler`, `RobustScaler`, urutan `OneHotEncoder`, dan 8 *centroid* K-Means ke `kmeans_model.json`.
* Memberikan nama persona yang ramah mahasiswa untuk masing-masing Klaster 0–7 berdasarkan analisis *centroid*.

## Fase 2: Setup Proyek & Design System (Hari 2)
* Inisialisasi proyek menggunakan `npm create vite@latest escapeplan -- --template react`.
* Instalasi Tailwind CSS, Lucide React, Recharts, dan konfigurasi *font* (`Plus Jakarta Sans` & `Inter`).
* Konfigurasi token warna solid (`#FFFFFF`, `#F8FAFC`, `#0F766E`, `#EA580C`, `#0F172A`) di `tailwind.config.js`.
* Pembuatan struktur folder (`src/components`, `src/utils`, `src/data`, `src/hooks`).

## Fase 3: Mesin Inferensi K-Means JS & Sistem Filter (Hari 3)
* Implementasi `mlEngine.js` (fungsi *scaler*, *Euclidean distance*, `predictCluster`, dan `calculateHaversineKm`).
* Verifikasi unit sederhana: memastikan prediksi 10 sampel data di JS cocok 100% dengan hasil Python di Colab.
* Membangun komponen *Floating Search Bar*, *Quick Filter Chips*, dan *DestinationCard* lengkap dengan fitur **"Destinasi Serupa"**.

## Fase 4: Hero 3D & Globe 3D Interaktif (Hari 4–5)
* Integrasi Hero 3D menggunakan `@react-three/fiber` (atau aset *low-poly* `.glb` + animasi pesawat bergerak bolak-balik).
* Integrasi Globe 3D menggunakan `react-globe.gl` dengan titik koordinat destinasi, warna pin sesuai klaster, kontrol rotasi $360^\circ$, dan *popup* interaktif.
* Sinkronisasi *state* antara klik pin di Globe 3D dan sorotan kartu destinasi.

## Fase 5: Trip Planner, Kalkulator Budget & Ekspor WA (Hari 6)
* Membangun panel **Trip Planner** dengan integrasi `localStorage`.
* Menampilkan **Estimasi Tiket Masuk** sebagai angka utama.
* Menambahkan *toggle* **Simulasi Transport & Patungan** (hitung per mahasiswa) dan tombol **"Salin Rencana Trip (WA)"**.

## Fase 6: Analisis Klaster ML & Maskot Interaktif (Hari 7)
* Membangun bagian **Analisis Klaster & Performa Model** (4 kartu metrik T3 + *Scatter Plot* Recharts).
* Membangun komponen **Maskot Pesawat** di pojok kanan bawah dengan *event listener* `mousemove` untuk *cursor tracking* dan pergantian ekspresi dinamis.

## Fase 7: Testing, Optimasi & Deployment (Hari 8)
* Uji responsivitas di Desktop dan Mobile.
* Optimasi ukuran aset gambar dan model 3D (kompresi *Draco* / *lazy loading*).
* *Push* ke repositori GitHub dan *deploy* produksi ke **Vercel** atau **Netlify**.