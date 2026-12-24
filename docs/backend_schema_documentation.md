# Backend & Client-Side Data Schema Documentation (BSD) — EscapePlan

> **Catatan Arsitektur:** Karena EscapePlan menggunakan **Opsi 1 (Full Client-Side)** tanpa *backend server*, dokumen ini mendefinisikan skema artefak JSON statis (hasil ekspor dari Colab T3), kontrak data penyimpanan lokal (`localStorage`), serta struktur objek inferensi di sisi klien.

## 1. Skema Dataset Destinasi (`public/data/destinations.json`)
File ini berisi 437 objek destinasi wisata yang telah dibersihkan dari `tourism_with_id.csv` (koordinat anomali $> 100\text{ km}$ telah dikoreksi ke median kota).

```json
{
  "Place_Id": 213,
  "Place_Name": "Sunrise Point Cukul",
  "Description": "Spot wisata alam untuk menikmati matahari terbit di Pangalengan...",
  "Category": "Cagar Alam",
  "City": "Bandung",
  "Price": 10000,
  "Rating": 4.7,
  "Lat": -7.2345,
  "Long": 107.5321,
  "Jarak_Pusat_Kota_km": 32.4,
  "Cluster_Id": 2,
  "Cluster_Name": "Alam Pinggiran Hemat",
  "Image_Url": "https://..."
}
```

## 2. Skema Artefak Model K-Means (`public/data/kmeans_model.json`)
File ini diekspor langsung dari objek `scikit-learn` (`sc_price`, `sc_dist`, `ohe`, `kmeans`) pada Tahap 3 agar inferensi JavaScript 100% akurat.

```json
{
  "model_info": {
    "algorithm": "K-Means",
    "k": 8,
    "scenario": "S1",
    "ari_stability": 0.931,
    "total_destinations": 437,
    "cities": ["Jakarta", "Bandung", "Yogyakarta", "Semarang", "Surabaya"]
  },
  "scalers": {
    "log_price_standard": {
      "mean": 8.1245,
      "scale": 3.4512
    },
    "jarak_robust": {
      "center": 6.85,
      "scale": 9.42
    }
  },
  "category_order": [
    "Bahari",
    "Budaya",
    "Cagar Alam",
    "Pusat Perbelanjaan",
    "Taman Hiburan",
    "Tempat Ibadah"
  ],
  "centroids": [
    [0.12, -0.45, 0, 1, 0, 0, 0, 0],
    [-1.20, 0.85, 0, 0, 1, 0, 0, 0]
  ],
  "cluster_personas": [
    {
      "id": 0,
      "name": "Wisata Kota Gratis",
      "color": "#0F766E",
      "description": "Destinasi budaya/ikonik di pusat kota dengan tiket Rp0."
    },
    {
      "id": 2,
      "name": "Alam Pinggiran Hemat",
      "color": "#0284C7",
      "description": "Wisata cagar alam di pinggiran kota dengan tiket terjangkau."
    }
  ]
}
```

## 3. Skema State & Penyimpanan Lokal (`localStorage`)
Key penyimpanan: `escapeplan_state_v1`

```json
{
  "selected_trip_ids": [213, 214, 215],
  "simulation": {
    "enabled": true,
    "transport_mode": "motor",
    "transport_rate_per_km": 2000,
    "food_and_parking": 30000,
    "group_size": 4
  },
  "last_filters": {
    "city": "Bandung",
    "category": "Cagar Alam",
    "max_budget": 50000,
    "distance_range": "pinggiran",
    "min_rating": 4.0
  }
}
```

## 4. Kontrak Fungsi Utilitas (`src/utils/mlEngine.js`)
* `predictCluster(price, distanceKm, category, modelJson) -> number`: Mengembalikan `Cluster_Id` ($0\dots7$).
* `getSimilarDestinations(placeId, destinations, limit = 4) -> Destination[]`: Mengembalikan destinasi lain dalam klaster yang sama, diurutkan berdasarkan `Rating` tertinggi.
* `calculateHaversineKm(lat1, lon1, lat2, lon2) -> number`: Mengembalikan jarak dalam kilometer.
* `formatWhatsAppItinerary(tripList, simulationState) -> string`: Menghasilkan teks siap salin untuk grup WhatsApp.