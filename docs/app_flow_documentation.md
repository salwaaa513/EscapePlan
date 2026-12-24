# App Flow Documentation (AFD) — EscapePlan

## 1. Alur Utama Pengguna (*High-Level User Flow*)

```mermaid
flowchart TD
    A[Landing di Hero 3D] --> B[Isi Filter Utama: Kota, Kategori, Budget, Jarak, Rating]
    B --> C[Klik 'Cari Rekomendasi']
    C --> D[Mesin K-Means JS Memfilter & Memeringkat Destinasi]
    D --> E[Tampil Daftar Destinasi & Pin di Globe 3D]
    E --> F{Aksi Pengguna}
    F -->|Klik Quick Chips| D
    F -->|Putar/Klik Pin Globe 3D| G[Highlight Kartu & Popup Info]
    F -->|Klik 'Destinasi Serupa'| H[Tampilkan 3-5 Tempat di Klaster K-Means Sama]
    F -->|Klik '+ Tambah ke Trip'| I[Masuk ke Panel Trip Planner]
    I --> J[Lihat Total Estimasi Tiket Masuk]
    J --> K{Aktifkan Toggle Simulasi?}
    K -->|Ya| L[Input Transport, Makan/Parkir & Jumlah Teman]
    L --> M[Hitung Total Estimasi per Mahasiswa]
    K -->|Tidak| N[Tetap Tampilkan Total Tiket Asli]
    M --> O[Klik 'Salin Rencana Trip WA']
    N --> O
```

## 2. Detail Alur Interaksi per Modul

### 2.1 Alur Pencarian & Rekomendasi
1. Pengguna membuka halaman utama, melihat Hero 3D (pesawat bergerak bolak-balik) dan *Floating Search Bar*.
2. Pengguna memilih filter (contoh: Kota *Bandung*, Kategori *Cagar Alam*, Budget $\le \text{Rp}50.000$, Jarak *Pinggiran Kota*, Rating $4.0+$) lalu menekan **Cari Rekomendasi**.
3. Halaman otomatis *scroll* halus ke bagian **Rekomendasi Destinasi & Globe 3D Interaktif**.
4. Daftar kartu diperbarui, dan kamera Globe 3D otomatis berputar (*fly-to*) menuju koordinat kota yang dipilih.

### 2.2 Alur Interaksi Globe 3D
1. Pengguna dapat menyeret (*drag*) globe untuk memutar $360^\circ$ dan *scroll*/klik tombol `+`/`-` untuk *zoom*.
2. Mengklik salah satu pin di globe akan memunculkan *tooltip* (Nama, Klaster, Harga) dan menyorot (*highlight*) kartu destinasi yang sesuai di kolom kiri.
3. Sebaliknya, mengklik kartu di kolom kiri akan mengarahkan fokus globe ke pin destinasi tersebut.

### 2.3 Alur Trip Planner & Kalkulator Budget
1. Pengguna menekan tombol **"+ Tambah ke Trip"** pada satu atau lebih kartu destinasi.
2. Destinasi masuk ke daftar **Destinasi Terpilih** (tersimpan otomatis di `localStorage` agar tidak hilang saat *refresh*).
3. Sistem menghitung otomatis **Estimasi Tiket Masuk** (penjumlahan `Price` asli) dan total jarak tempuh antar destinasi.
4. Jika pengguna mengaktifkan *toggle* **"Aktifkan Simulasi Transport & Patungan"**, panel form terbuka:
   * Pengguna mengatur estimasi transport, makan/parkir, dan jumlah teman.
   * Sistem menampilkan **Total Estimasi per Mahasiswa** beserta label status (misal: *"Hemat & Sesuai Budget Mahasiswa"*).
5. Pengguna menekan **"Salin Rencana Trip (WA)"** $\rightarrow$ muncul notifikasi *toast* *"Berhasil disalin!"*.

### 2.4 Alur Interaksi Maskot (Pojok Kanan Bawah)
1. **Idle / Mouse Move:** Mata dan orientasi kepala maskot pesawat mengikuti koordinat kursor `(clientX, clientY)` secara halus.
2. **Event-Driven Expressions:**
   * Saat membuka web: Ekspresi ceria + balon teks *"Hai! Mau liburan hemat ke mana?"*.
   * Saat menambahkan destinasi gratis (Rp0): Ekspresi berbinar (*excited*).
   * Saat hasil filter kosong: Ekspresi bingung + saran *"Coba naikkan budget atau ubah filter ya!"*.
   * Saat diklik: Maskot melompat kecil dan menampilkan tips acak seputar 8 klaster wisata.

## 3. Penanganan Kondisi Khusus (*Edge Cases*)
* **Hasil Pencarian Kosong:** Menampilkan ilustrasi ramah dengan tombol **"Reset Filter"** dan saran destinasi terdekat dari klaster yang sama.
* **WebGL Tidak Didukung:** Jika perangkat pengguna tidak mendukung WebGL untuk Globe 3D, otomatis *fallback* ke peta 2D ringan (Leaflet).