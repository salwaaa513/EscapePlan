# Design Brief Documentation (DBD) — EscapePlan

## 1. Filosofi Desain
Desain **EscapePlan** mengusung gaya **Clean, Modern, & Solid** tanpa gradasi warna yang mencolok. Pendekatan ini menggunakan aturan warna **60-30-10** agar nyaman dipandang dalam waktu lama, menonjolkan elemen 3D (Hero, Globe, Maskot), serta menjaga keterbacaan data *Machine Learning*.

## 2. Sistem Warna (*Color Palette — Solid Only*)

| Peran | Nama Warna | Kode HEX | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Latar Utama (60%)** | Pure White | `#FFFFFF` | Kartu destinasi, panel kalkulator, navbar. |
| **Latar Sekunder** | Cool Slate 50 | `#F8FAFC` | Latar belakang *section* bergantian (Hero, Trip Planner). |
| **Warna Utama (30%)** | Deep Teal | `#0F766E` | Judul merek, tombol aktif, *toggle*, tombol WA, *border* fokus. |
| **Warna Pendukung** | Soft Mint | `#F0FDFA` | *Badge* klaster, kotak indikator *"Hemat & Sesuai Budget"*. |
| **Aksen CTA (10%)** | Warm Coral | `#EA580C` / `#F97316` | Khusus tombol utama **"Cari Rekomendasi"** agar kontras. |
| **Teks Utama** | Slate 900 | `#0F172A` | Judul utama (*Heading*) dan angka metrik. |
| **Teks Sekunder** | Slate 600 | `#475569` | Deskripsi, subjudul, dan metadata kartu. |
| **Garis Tepi** | Slate 200 | `#E2E8F0` | *Border* kartu, input form, dan pemisah (*divider*). |

*Catatan: Tidak menggunakan gradasi latar belakang atau gradasi bergerak.*

## 3. Tipografi
* **Font Utama (Heading & UI):** `Plus Jakarta Sans` (Bold / ExtraBold untuk judul, SemiBold untuk tombol & label).
* **Font Pendukung (Body & Angka):** `Inter` (Regular / Medium, menggunakan `tabular-nums` untuk harga dan metrik agar rapi).

## 4. Struktur Tata Letak (*Layout Sections*)
1. **Navbar (Sticky):** Logo EscapePlan di kiri, 4 menu navigasi (*Beranda*, *Rekomendasi*, *Trip Planner*, *Analisis ML*) di tengah, dan tombol *"Mulai Perjalanan"* di kanan.
2. **Section 1 — Hero 3D:** Grid 2 kolom (Teks & CTA di kiri, Diorama Pulau 3D + Pesawat bergerak bolak-balik di kanan), diikuti *Floating Search Bar* di bagian bawah Hero.
3. **Section 2 — Rekomendasi & Globe 3D:** Baris *Quick Filter Chips* di atas, lalu grid 2 kolom (Daftar kartu destinasi di kiri dengan *scroll* rapi, Globe 3D interaktif $360^\circ$ di kanan).
4. **Section 3 — Trip Planner & Kalkulator Budget:** Kartu besar 2 kolom (Daftar destinasi terpilih di kiri, rincian Estimasi Tiket Masuk + *toggle* Simulasi Transport & Patungan di kanan).
5. **Section 4 — Analisis Klaster & Performa Model:** 4 kartu metrik putih bersih dengan aksen garis/ikon tipis (437 Destinasi, 5 Kota, 8 Klaster, 93,1% ARI), diikuti kartu lebar berisi *Scatter Plot* sebaran klaster.
6. **Footer:** Latar gelap solid (`#0F172A`) dengan informasi proyek *Data Science* mahasiswa.

## 5. Panduan Aset 3D & Maskot
* **Hero 3D:** Pulau isometrik *low-poly* menampilkan ikon wisata Indonesia (gunung, pantai, candi) dengan pesawat putih-teal terbang melingkar/bolak-balik secara halus.
* **Globe 3D:** Tekstur peta bumi bergaya *stylized/clean*, fokus awal di wilayah Pulau Jawa (Indonesia), dengan pin 3D berwarna sesuai klaster.
* **Maskot Pojok Kanan Bawah:** Karakter pesawat-robot *chibi* modern bernuansa putih, *teal*, dan aksen *coral* (terinspirasi gaya robot pesawat ramah anak/mahasiswa namun lebih bersih dan modern). Posisi `fixed` di pojok kanan bawah (`bottom-6 right-6`, `z-50`), ukuran proporsional (`80px–110px`) agar tidak menutupi konten utama.