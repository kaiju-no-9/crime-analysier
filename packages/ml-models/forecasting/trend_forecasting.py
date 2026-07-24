"""
Time-Series Trend Forecasting over PostgreSQL CaseMaster database.
Aggregates FIR counts by day, runs seasonal decomposition, and flags anomalies.
"""

import os
import json
import pandas as pd
import numpy as np
import psycopg2
from statsmodels.tsa.seasonal import seasonal_decompose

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


def fetch_dates_from_postgres():
    conn = get_pg_connection()
    if not conn:
        return None

    try:
        cursor = conn.cursor()
        cursor.execute('SELECT "CrimeRegisteredDate"::text FROM "CaseMaster" WHERE "CrimeRegisteredDate" IS NOT NULL;')
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        if not rows:
            return None

        dates = [r[0] for r in rows]
        df = pd.DataFrame({"date_filed": dates})
        df["date_filed"] = pd.to_datetime(df["date_filed"])

        daily_counts = df.groupby("date_filed").size()
        full_range = pd.date_range(daily_counts.index.min(), daily_counts.index.max(), freq="D")
        daily_counts = daily_counts.reindex(full_range, fill_value=0)
        daily_counts.index.name = "date"
        return daily_counts
    except Exception:
        if conn:
            conn.close()
        return None


def load_daily_counts(records_path="records.json"):
    counts = fetch_dates_from_postgres()
    if counts is not None:
        return counts

    if not os.path.exists(records_path):
        records_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "records.json")

    if os.path.exists(records_path):
        with open(records_path) as f:
            records = json.load(f)

        df = pd.DataFrame(records)
        df["date_filed"] = pd.to_datetime(df["date_filed"])

        daily_counts = df.groupby("date_filed").size()
        full_range = pd.date_range(daily_counts.index.min(), daily_counts.index.max(), freq="D")
        daily_counts = daily_counts.reindex(full_range, fill_value=0)
        daily_counts.index.name = "date"
        return daily_counts

    # Fallback dummy series
    dates = pd.date_range("2026-01-01", "2026-01-30", freq="D")
    return pd.Series(1, index=dates, name="date")


def detect_anomalies(daily_counts, period=30, threshold=2.5):
    if len(daily_counts) < period * 2:
        period = max(2, len(daily_counts) // 2)

    decomposition = seasonal_decompose(daily_counts, model="additive", period=period)
    resid = decomposition.resid.dropna()

    std = resid.std()
    mean = resid.mean()

    if std == 0 or np.isnan(std):
        anomalies = pd.Series(dtype=float)
    else:
        anomalies = resid[(resid - mean).abs() > threshold * std]

    return decomposition, anomalies


def get_trends(records_path="records.json", period=30, threshold=2.5):
    daily_counts = load_daily_counts(records_path)
    decomposition, anomalies = detect_anomalies(daily_counts, period=period, threshold=threshold)

    trend_line = [
        {"date": str(d.date()), "count": int(c), "trend": float(t) if not np.isnan(t) else None}
        for d, c, t in zip(daily_counts.index, daily_counts.values, decomposition.trend)
    ]

    anomaly_list = [
        {"date": str(d.date()), "actual_count": int(daily_counts.loc[d]), "deviation": float(v)}
        for d, v in anomalies.items()
    ]

    return {
        "trend_line": trend_line,
        "anomalies": anomaly_list,
        "n_anomalies": len(anomaly_list),
    }


if __name__ == "__main__":
    result = get_trends()
    print(f"Found {result['n_anomalies']} anomalies")
    for a in result["anomalies"]:
        print(f"  {a['date']}: {a['actual_count']} cases (deviation: {a['deviation']:.2f})")