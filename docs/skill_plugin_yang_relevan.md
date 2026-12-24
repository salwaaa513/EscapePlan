# Skill & Plugin yang Relevan — EscapePlan

Dokumen ini merangkum daftar pustaka (*packages*), *plugin* pendukung, alat desain 3D, serta keterampilan teknis yang dibutuhkan untuk mengeksekusi proyek EscapePlan (Opsi 1).

## 1. NPM Packages & Pustaka Utama (Frontend)
* **Core & Styling:**
  * `react`, `react-dom`, `vite` — Fondasi SPA modern.
  * `tailwindcss`, `postcss`, `autoprefixer` — *Utility-first CSS* untuk warna solid yang rapi.
  * `lucide-react` — Ikon antarmuka bersih.
* **3D & Peta Globe:**
  * `three`, `@react-three/fiber`, `@react-three/drei` — Rendering objek 3D Hero (pulau & pesawat animasi).
  * `react-globe.gl` (atau `cobe`) — Globe 3D interaktif yang bisa diputar $360^\circ$ dengan pin koordinat.
* **Visualisasi Data & Animasi:**
  * `recharts` — *Scatter plot* interaktif untuk bagian Analisis Klaster ML.
  * `framer-motion` — Transisi halus, *micro-interactions*, dan animasi *tracking* kursor maskot.
  * `react-hot-toast` — Notifikasi *toast* saat menyalin rencana trip ke WhatsApp.

## 2. Alat Pembuatan Aset 3D & Maskot
* **Spline (`spline.design`):** Sangat direkomendasikan untuk membuat diorama pulau 3D & pesawat animasi tanpa harus *coding* geometri Three.js dari nol (bisa langsung diekspor ke React).
* **Rive (`rive.app`):** Ideal untuk membuat **Maskot Pesawat Interaktif** yang bisa mengikuti arah kursor (*State Machine* + *Look-at*) dan berganti ekspresi secara ringan.
* **Blender + glTF-Transform:** Jika ingin membuat atau mengompresi model `.glb` sendiri agar ukurannya di bawah $2\text{ MB}$.

## 3. Ekstensi VS Code yang Direkomendasikan
* **Tailwind CSS IntelliSense:** Autocomplete kelas warna dan tata letak Tailwind.
* **ES7+ React/Redux/React-Native Snippets:** Mempercepat penulisan komponen React.
* **Prettier - Code Formatter:** Menjaga kerapian kode secara otomatis.
* **glTF Tools:** Untuk pratinjau file model 3D (`.glb`/`.gltf`) langsung di dalam VS Code.

## 4. Keterampilan (*Skills*) yang Dibutuhkan Tim
1. **Data Science / Python (Tahap Ekspor):** Memahami cara mengekspor atribut `scikit-learn` (`mean_`, `scale_`, `center_`, `cluster_centers_`) ke JSON.
2. **Frontend React & State Management:** Menguasai *React Hooks* (`useState`, `useEffect`, `useMemo`, `localStorage`) untuk filter *real-time* dan *Trip Planner*.
3. **Dasar 3D Web (Three.js / Globe.gl):** Memahami konsep kamera, pencahayaan (*lighting*), dan koordinat geografis (`Lat`, `Long`) pada bola dunia 3D.
4. **UI/UX Micro-interaction:** Mengelola *event* kursor (`window.addEventListener('mousemove')`) dengan performa baik (*throttling* / `requestAnimationFrame`) untuk animasi maskot.