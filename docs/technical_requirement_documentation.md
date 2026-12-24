# Technical Requirement Documentation (TRD) — EscapePlan

## 1. Arsitektur Sistem (Opsi 1: Full Client-Side SPA)
EscapePlan dibangun sebagai *Single Page Application* (SPA) statis tanpa *backend server*. Seluruh dataset bersih (437 baris) dan parameter model K-Means ($k=8$) diekspor dari Google Colab ke format JSON statis, lalu diproses langsung di browser pengguna.

**Keunggulan Arsitektur:**
* Bebas *cold-start* atau *server sleep* saat demo/presentasi.
* Latensi inferensi ML $< 5\text{ ms}$ karena perhitungan dilakukan secara lokal di memori browser.
* Biaya *hosting* Rp0 (gratis penuh di Vercel atau Netlify).

## 2. Tech Stack

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework UI** | React 18+ & Vite | Ekosistem matang, *build* super cepat, dan dukungan kuat untuk pustaka 3D. |
| **Styling** | Tailwind CSS v3/v4 | Memudahkan penerapan palet warna solid yang konsisten dan desain responsif. |
| **3D Hero & Globe** | Three.js (`@react-three/fiber`, `@react-three/drei`) & `react-globe.gl` | Mendukung animasi pesawat 3D *low-poly* dan globe 3D interaktif $360^\circ$ yang ringan. |
| **Visualisasi Data** | Recharts | Grafik *scatter plot* klaster yang responsif, ringan, dan mudah dikustomisasi. |
| **Animasi & Maskot** | Framer Motion + SVG/Canvas atau Rive | Animasi *tracking* kursor dan transisi ekspresi maskot yang mulus ($60\text{ fps}$). |
| **Ikon** | Lucide React | Ikon minimalis dan seragam yang selaras dengan gaya UI bersih. |
| **Deployment** | Netlify / Vercel | CI/CD otomatis dari GitHub dengan CDN global. |

## 3. Spesifikasi Mesin Inferensi ML (Client-Side)
Model K-Means ($k=8$, Skenario S1) dari Tahap 3 direplikasi secara matematis di JavaScript:

1. **Transformasi Fitur Input:**
   * **Harga (`Price`):** Transformasi logaritmik $x_{\text{log}} = \ln(1 + \text{Price})$, lalu *StandardScaler*:
     $$z_{\text{price}} = \frac{x_{\text{log}} - \mu_{\text{price}}}{\sigma_{\text{price}}}$$
   * **Jarak (`Jarak_Pusat_Kota_km`):** *RobustScaler* menggunakan median ($Q_2$) dan *Interquartile Range* ($\text{IQR} = Q_3 - Q_1$):
     $$z_{\text{dist}} = \frac{x_{\text{dist}} - Q_2}{\text{IQR}}$$
   * **Kategori (`Category`):** *One-Hot Encoding* (vektor biner sepanjang 6 dimensi).
2. **Prediksi Klaster:**
   Menghitung jarak Euclidean antara vektor input $\mathbf{v}$ terhadap 8 *centroid* $\mathbf{c}_j$ ($j \in \{0, \dots, 7\}$):
   $$d(\mathbf{v}, \mathbf{c}_j) = \sqrt{\sum_{i=1}^{n} (v_i - c_{j,i})^2}$$
   Klaster terpilih adalah $\arg\min_j d(\mathbf{v}, \mathbf{c}_j)$.
3. **Pemeringkatan (*Ranking*):**
   Kolom `Rating` tidak masuk fitur klaster, melainkan digunakan sebagai pengurut prioritas rekomendasi di dalam klaster terpilih.

## 4. Perhitungan Jarak Antar Destinasi (Haversine)
Untuk mengurutkan dan menghitung estimasi jarak antar destinasi terpilih di *Trip Planner*, digunakan rumus *Haversine* dengan jari-jari bumi $R = 6371\text{ km}$:
$$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
$$d = 2R \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1-a}\right)$$

## 5. Persyaratan Non-Fungsional
* **Performa 3D:** Model 3D (`.glb`) wajib dikompresi dengan *Draco* ukuran $< 2\text{ MB}$ agar tidak membebani GPU laptop/HP.
* **Responsivitas:** Mendukung layar Desktop ($\ge 1024\text{px}$), Tablet, dan Mobile ($\ge 375\text{px}$). Pada layar kecil, Globe 3D ditempatkan di atas daftar kartu atau dalam tab terpisah.
* **Kompatibilitas Browser:** Chrome, Edge, Safari, dan Firefox versi terbaru dengan dukungan WebGL 2.0.