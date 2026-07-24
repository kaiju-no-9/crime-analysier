"""
Hotspot Detection — DBSCAN & KDE clustering over PostgreSQL geospatial case data.
"""

import os
import json
import numpy as np
import psycopg2
from sklearn.cluster import DBSCAN
from sklearn.neighbors import KernelDensity

PG_HOST = os.environ.get("PG_HOST", "localhost")
PG_PORT = os.environ.get("PG_PORT", "5432")
PG_DBNAME = os.environ.get("PG_DBNAME", "crime_intel")
PG_USER = os.environ.get("PG_USER", "postgres")
PG_PASSWORD = os.environ.get("PG_PASSWORD", "postgres")


def get_pg_connection():
    try:
        conn_str = os.environ.get("DATABASE_URL")
        if conn_str:
            return psycopg2.connect(conn_str)
        return psycopg2.connect(
            host=PG_HOST,
            port=PG_PORT,
            dbname=PG_DBNAME,
            user=PG_USER,
            password=PG_PASSWORD
        )
    except Exception:
        return None


def fetch_coords_from_postgres():
    conn = get_pg_connection()
    if not conn:
        return None, None

    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT "CrimeNo" AS fir_number, latitude::float, longitude::float
            FROM "CaseMaster"
            WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
        """)
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        if not rows:
            return None, None

        records = [{"fir_number": r[0], "latitude": r[1], "longitude": r[2]} for r in rows]
        coords = np.array([[r["latitude"], r["longitude"]] for r in records])
        return records, coords
    except Exception:
        if conn:
            conn.close()
        return None, None


def load_coords(records_path="records.json"):
    records, coords = fetch_coords_from_postgres()
    if records is not None and len(records) > 0:
        return records, coords

    if not os.path.exists(records_path):
        records_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "records.json")

    if os.path.exists(records_path):
        with open(records_path) as f:
            records = json.load(f)
        coords = np.array([[r["latitude"], r["longitude"]] for r in records])
        return records, coords

    # Minimal fallback dummy
    dummy_records = [{"fir_number": "1/2026", "latitude": 12.9716, "longitude": 77.5946}]
    dummy_coords = np.array([[12.9716, 77.5946]])
    return dummy_records, dummy_coords


def run_dbscan(coords, eps=0.005, min_samples=12):
    db = DBSCAN(eps=eps, min_samples=min_samples).fit(coords)
    return db.labels_


def summarize_clusters(records, coords, labels):
    clusters = {}
    for rec, coord, label in zip(records, coords, labels):
        if label == -1:
            continue
        clusters.setdefault(label, {"points": [], "fir_numbers": []})
        clusters[label]["points"].append(coord)
        clusters[label]["fir_numbers"].append(rec["fir_number"])

    summary = []
    for cluster_id, data in clusters.items():
        pts = np.array(data["points"])
        summary.append({
            "cluster_id": int(cluster_id),
            "case_count": len(data["fir_numbers"]),
            "center_lat": float(pts[:, 0].mean()),
            "center_lon": float(pts[:, 1].mean()),
            "fir_numbers": data["fir_numbers"],
        })
    return sorted(summary, key=lambda c: -c["case_count"])


def get_hotspots(records_path="records.json", eps=0.005, min_samples=12):
    records, coords = load_coords(records_path)
    labels = run_dbscan(coords, eps=eps, min_samples=min_samples)
    n_clusters = len(set(labels)) - (1 if -1 in labels else 0)
    n_noise = int(np.sum(labels == -1))
    return {
        "n_clusters": n_clusters,
        "n_noise_points": n_noise,
        "clusters": summarize_clusters(records, coords, labels),
    }


def get_density_grid(records_path="records.json", grid_size=50, bandwidth=0.01):
    records, coords = load_coords(records_path)

    kde = KernelDensity(bandwidth=bandwidth, kernel="gaussian")
    kde.fit(coords)

    lat_min, lat_max = coords[:, 0].min(), coords[:, 0].max()
    lon_min, lon_max = coords[:, 1].min(), coords[:, 1].max()

    lat_grid = np.linspace(lat_min, lat_max, grid_size)
    lon_grid = np.linspace(lon_min, lon_max, grid_size)
    lat_mesh, lon_mesh = np.meshgrid(lat_grid, lon_grid)
    grid_points = np.column_stack([lat_mesh.ravel(), lon_mesh.ravel()])

    log_density = kde.score_samples(grid_points)
    density = np.exp(log_density)
    density = (density - density.min()) / (density.max() - density.min())

    return [
        {"lat": float(lat), "lon": float(lon), "intensity": float(d)}
        for lat, lon, d in zip(grid_points[:, 0], grid_points[:, 1], density)
    ]


if __name__ == "__main__":
    result = get_hotspots()
    print(f"Found {result['n_clusters']} clusters, {result['n_noise_points']} noise points")
    for c in result["clusters"]:
        print(f"  Cluster {c['cluster_id']}: {c['case_count']} cases "
              f"@ ({c['center_lat']:.4f}, {c['center_lon']:.4f})")