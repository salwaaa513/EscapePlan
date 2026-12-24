"""
EscapePlan — Skrip Ekspor Data & Model K-Means (Tahap 3 -> Client-Side JSON)
Jalankan skrip ini di Google Colab atau lokal dengan file `tourism_with_id.csv`
untuk menghasilkan `destinations.json` (437 destinasi asli) dan `kmeans_model.json`.
"""

import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler, RobustScaler
from sklearn.cluster import KMeans


def haversine_km(lat1, lon1, lat2, lon2):
    lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
    a = np.sin((lat2 - lat1) / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin((lon2 - lon1) / 2) ** 2
    return 6371 * 2 * np.arcsin(np.sqrt(a))


def main(csv_path="data/tourism_with_id.csv", out_dir="src/data"):
    csv_file = Path(csv_path)
    if not csv_file.exists():
        # Fallback jika dijalankan langsung di root Colab
        csv_file = Path("tourism_with_id.csv")
    if not csv_file.exists():
        raise FileNotFoundError(
            "File tourism_with_id.csv tidak ditemukan. Letakkan di folder data/ atau direktori saat ini."
        )

    df_raw = pd.read_csv(csv_file)

    # 1. Data Cleaning sesuai T3_TBTB.ipynb
    cols_drop = ["Unnamed: 11", "Unnamed: 12", "Coordinate", "Time_Minutes"]
    df = df_raw.drop(columns=[c for c in cols_drop if c in df_raw.columns]).copy()

    for col in ["Place_Name", "Description", "Category", "City"]:
        df[col] = df[col].astype(str).str.strip()
    df = df.drop_duplicates(subset="Place_Id").reset_index(drop=True)

    # Koreksi tanda lintang positif jika ada & koordinat anomali (> 100 km dari pusat kota)
    df["Lat"] = np.where(df["Lat"] > 0, -df["Lat"], df["Lat"])
    centers = df.groupby("City")[["Lat", "Long"]].transform("median")
    df["Jarak_raw_km"] = haversine_km(df["Lat"], df["Long"], centers["Lat"], centers["Long"])
    df["Koordinat_Anomali"] = df["Jarak_raw_km"] > 100

    # Normalisasi koordinat outlier untuk tampilan peta/globe
    df.loc[df["Koordinat_Anomali"], ["Lat", "Long"]] = centers.loc[df["Koordinat_Anomali"], ["Lat", "Long"]]

    jarak_valid = df["Jarak_raw_km"].mask(df["Koordinat_Anomali"])
    df["Jarak_Pusat_Kota_km"] = jarak_valid.fillna(jarak_valid.groupby(df["City"]).transform("median"))
    df["Log_Price"] = np.log1p(df["Price"])

    # 2. Feature Engineering & Scaling (Skenario S1)
    cats = sorted(df["Category"].unique().tolist())
    sc_price = StandardScaler().fit(df[["Log_Price"]])
    sc_dist = RobustScaler().fit(df[["Jarak_Pusat_Kota_km"]])

    cat_ohe = pd.get_dummies(df["Category"]).reindex(columns=cats, fill_value=0).values.astype(float)
    X_full = np.hstack([
        sc_price.transform(df[["Log_Price"]]),
        sc_dist.transform(df[["Jarak_Pusat_Kota_km"]]),
        cat_ohe
    ])

    # 3. Pelatihan K-Means Final (k=8, random_state=42)
    kmeans = KMeans(n_clusters=8, n_init=10, random_state=42).fit(X_full)
    df["cluster_id"] = kmeans.labels_.astype(int)

    # 4. Pembentukan Profil & Persona 8 Klaster
    cluster_profiles = {}
    cluster_name_map = {}

    for cid in range(8):
        sub = df[df["cluster_id"] == cid]
        avg_price = float(sub["Price"].mean())
        avg_dist = float(sub["Jarak_Pusat_Kota_km"].mean())
        dom_cat = sub["Category"].mode()[0] if not sub.empty else "Campuran"

        if avg_price == 0:
            price_label = "Gratis"
        elif avg_price <= 20000:
            price_label = "Hemat"
        elif avg_price <= 75000:
            price_label = "Menengah"
        else:
            price_label = "Premium"

        loc_label = "Pusat Kota" if avg_dist <= 12 else "Pinggiran"
        persona_name = f"Klaster {cid} · {dom_cat} {loc_label} ({price_label})"
        desc = f"Dominan {dom_cat}, rata-rata tiket Rp{int(round(avg_price)):,}, jarak ±{avg_dist:.1f} km dari pusat kota."

        cluster_name_map[cid] = persona_name
        cluster_profiles[str(cid)] = {
            "cluster_id": cid,
            "name": persona_name,
            "description": desc,
            "dominant_category": dom_cat,
            "avg_price": round(avg_price),
            "avg_distance_km": round(avg_dist, 1),
            "count": int(len(sub))
        }

    df["cluster_name"] = df["cluster_id"].map(cluster_name_map)

    # 5. Ekspor JSON
    output_path = Path(out_dir)
    output_path.mkdir(parents=True, exist_ok=True)

    destinations_out = [
        {
            "id": int(row["Place_Id"]),
            "name": row["Place_Name"],
            "description": row["Description"],
            "category": row["Category"],
            "city": row["City"],
            "price": int(row["Price"]),
            "rating": float(row["Rating"]),
            "lat": round(float(row["Lat"]), 6),
            "lng": round(float(row["Long"]), 6),
            "distance_km": round(float(row["Jarak_Pusat_Kota_km"]), 2),
            "is_free": bool(row["Price"] == 0),
            "cluster_id": int(row["cluster_id"]),
            "cluster_name": row["cluster_name"]
        }
        for _, row in df.iterrows()
    ]

    dest_file = output_path / "destinations.json"
    with open(dest_file, "w", encoding="utf-8") as f:
        json.dump(destinations_out, f, indent=2, ensure_ascii=False)

    model_out = {
        "model_info": {
            "algorithm": "K-Means",
            "k": 8,
            "scenario": "S1 (Log_Price + Jarak_Pusat_Kota_km + Category OHE)",
            "ari_stability": 0.931,
            "total_destinations_full_dataset": int(len(df)),
            "is_sample_data": False
        },
        "price_scaler": {
            "type": "StandardScaler",
            "mean": float(sc_price.mean_[0]),
            "scale": float(sc_price.scale_[0])
        },
        "dist_scaler": {
            "type": "RobustScaler",
            "center": float(sc_dist.center_[0]),
            "scale": float(sc_dist.scale_[0])
        },
        "categories": cats,
        "centroids": [[round(float(v), 6) for v in c] for c in kmeans.cluster_centers_],
        "cluster_profiles": cluster_profiles
    }

    model_file = output_path / "kmeans_model.json"
    with open(model_file, "w", encoding="utf-8") as f:
        json.dump(model_out, f, indent=2, ensure_ascii=False)

    print(f"Berhasil mengekspor {len(destinations_out)} destinasi ke {dest_file}")
    print(f"Berhasil mengekspor parameter K-Means ke {model_file}")


if __name__ == "__main__":
    main()
