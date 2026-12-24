# Product Requirement Documentation (PRD) — EscapePlan

## 1. Ringkasan Produk
**EscapePlan** adalah aplikasi web *Student Trip & Budget Planner* berbasis *Machine Learning* (*K-Means Clustering*) yang membantu mahasiswa Indonesia merencanakan liburan hemat secara transparan. Aplikasi ini memanfaatkan dataset pariwisata Indonesia (`tourism_with_id.csv` — 437 destinasi di 5 kota utama) untuk mengelompokkan tempat wisata berdasarkan harga tiket, jarak dari pusat kota, dan kategori, serta menyediakan kalkulator anggaran dan peta globe 3D interaktif.

## 2. Latar Belakang & Masalah
* Mahasiswa sering kesulitan mencari destinasi wisata yang sesuai dengan *budget* terbatas tanpa harus mengecek harga dan jarak satu per satu.
* Banyak platform travel hanya menampilkan harga tiket secara terpisah tanpa membantu simulasi patungan atau rekomendasi alternatif yang mirip.
* Proyek *data science* membutuhkan antarmuka yang tidak hanya fungsional, tetapi juga transparan dalam menampilkan hasil dan validitas model *Machine Learning*.

## 3. Target Pengguna
* **Utama:** Mahasiswa di Indonesia (usia 18–24 tahun) yang mencari destinasi *healing* atau liburan singkat (*short escape*) bersama teman dengan anggaran terbatas.
* **Sekunder:** Mentor, juri, dan akademisi yang mengevaluasi penerapan *Machine Learning* (*unsupervised learning*) pada kasus nyata.

## 4. Fitur Utama (Functional Requirements)

### 4.1 Hero 3D & Pencarian Utama (*Smart Filter*)
* Ilustrasi 3D destinasi wisata dengan animasi pesawat yang bergerak bolak-balik (kanan–kiri).
* *Floating Search Bar* dengan 5 parameter filter: **Kota** (Jakarta, Bandung, DIY, Semarang, Surabaya), **Kategori** (6 kategori), **Budget Maksimal**, **Jarak dari Pusat Kota**, dan **Rating Minimal**.

### 4.2 Rekomendasi Destinasi & Globe 3D Interaktif
* **Quick Filter Chips:** Filter satu klik khusus mahasiswa (*Semua*, *Wisata Gratis Rp0*, *Rating $\ge 4.5$*, *Dekat Pusat Kota ($< 10\text{ km}$)*, *Alam Terbuka*, *Budaya & Sejarah*).
* **Daftar Kartu Destinasi:** Menampilkan foto, nama tempat, label klaster K-Means (persona ramah mahasiswa), rating, jarak dari pusat kota, harga tiket masuk, tombol **"+ Tambah ke Trip"**, dan fitur **"Cari Destinasi Serupa"** (berdasarkan klaster yang sama).
* **Globe 3D Interaktif:** Bola dunia 3D yang dapat diputar $360^\circ$ dan di-*zoom*, menampilkan pin lokasi destinasi sesuai warna klaster serta *popup* ringkas saat diklik.

### 4.3 Trip Planner & Kalkulator Budget
* **Daftar Destinasi Terpilih:** Menampilkan tempat yang ditambahkan ke rencana perjalanan lengkap dengan urutan dan estimasi jarak antar destinasi (menggunakan rumus *Haversine*).
* **Estimasi Tiket Masuk (Utama — Data Asli):** Total harga tiket (`Price`) murni dari dataset Kaggle.
* **Simulasi Transport & Patungan (Toggle Opsional):** Sakelar untuk mengaktifkan perhitungan tambahan (pilihan transport berbasis jarak, input makan/parkir, dan jumlah teman untuk membagi biaya) guna menampilkan **Total Estimasi per Mahasiswa** beserta indikator status *budget*.
* **Salin Rencana Trip (WA):** Tombol *Copy to Clipboard* yang menghasilkan ringkasan teks rapi siap tempel ke grup WhatsApp.

### 4.4 Analisis Klaster & Performa Model (Transparansi ML)
* Pengganti bagian testimoni, berisi 4 kartu metrik asli hasil eksperimen T3: **437 Destinasi Terkurasi**, **5 Kota Utama**, **8 Klaster K-Means**, dan **93,1% Stabilitas ARI** (*30x Repeated Hold-Out*).
* Grafik *scatter plot* interaktif sebaran 8 klaster K-Means (Harga Tiket vs Rating / Jarak).

### 4.5 Maskot Interaktif 3D/2.5D
* Maskot karakter pesawat-robot modern di pojok kanan bawah layar.
* Dapat merespons pergerakan kursor (mata/kepala mengikuti arah kursor), berubah ekspresi sesuai interaksi pengguna (misal: senang saat *budget* hemat, menyapa saat membuka web), dan menampilkan gelembung pesan singkat (*tooltip* tips liburan).

## 5. Metrik Keberhasilan
* Waktu muat halaman (*Initial Load*) $< 3$ detik di jaringan standar.
* Hasil inferensi klaster K-Means di *client-side* (JavaScript) 100% identik dengan model `scikit-learn` di Python.
* Pengguna dapat menyusun *itinerary* dan menyalin rincian biaya ke WhatsApp dalam $< 1$ menit.

## 6. Batasan Ruang Lingkup (*Out of Scope*)
* Tidak mencakup pemesanan tiket (*booking*) atau transaksi pembayaran (*payment gateway*).
* Tidak menggunakan sistem autentikasi/login pengguna (*stateless* dengan penyimpanan `localStorage`).
* Tidak menggunakan *backend server* Python secara *live* (seluruh inferensi berjalan di sisi klien).