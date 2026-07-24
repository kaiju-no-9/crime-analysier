import os
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["NUMEXPR_NUM_THREADS"] = "1"

import json
import pandas as pd
import numpy as np
import xgboost as xgb
import shap
import psycopg2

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


def fetch_records_from_postgres():
    conn = get_pg_connection()
    if not conn:
        return None

    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a."AccusedName" AS accused_name, c."CrimeRegisteredDate"::text AS date_filed, sh."CrimeHeadName" AS crime_type
            FROM "Accused" a
            JOIN "CaseMaster" c ON a."CaseMasterID" = c."CaseMasterID"
            LEFT JOIN "CrimeSubHead" sh ON c."CrimeMinorHeadID" = sh."CrimeSubHeadID";
        """)
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        if not rows:
            return None

        return [{"accused_name": r[0], "date_filed": r[1], "crime_type": r[2] or "General"} for r in rows]
    except Exception:
        if conn:
            conn.close()
        return None


def load_records(records_path="records.json"):
    records = fetch_records_from_postgres()
    if records is not None and len(records) > 0:
        return records

    if not os.path.exists(records_path):
        records_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "records.json")

    if os.path.exists(records_path):
        with open(records_path) as f:
            return json.load(f)

    # Fallback mock records
    return [
        {"accused_name": "Devansh Rajan", "date_filed": "2026-01-01", "crime_type": "Burglary"},
        {"accused_name": "Devansh Rajan", "date_filed": "2026-01-10", "crime_type": "Theft"},
        {"accused_name": "Devansh Rajan", "date_filed": "2026-01-20", "crime_type": "Robbery"},
        {"accused_name": "Devansh Rajan", "date_filed": "2026-02-01", "crime_type": "Assault"}
    ]


def build_features(records):
    df = pd.DataFrame(records)
    df["date_filed"] = pd.to_datetime(df["date_filed"])

    features = []
    for name, group in df.groupby("accused_name"):
        group = group.sort_values("date_filed")
        prior_case_count = len(group)
        n_distinct_crime_types = group["crime_type"].nunique()

        if len(group) > 1:
            gaps = group["date_filed"].diff().dt.days.dropna()
            avg_days_between = float(gaps.mean())
        else:
            avg_days_between = 999.0

        features.append({
            "accused_name": name,
            "prior_case_count": prior_case_count,
            "n_distinct_crime_types": n_distinct_crime_types,
            "avg_days_between_offenses": avg_days_between,
        })

    return pd.DataFrame(features)


def label_risk(feature_df):
    volume_score = (feature_df["prior_case_count"] >= 4).astype(int)
    diversity_score = (feature_df["n_distinct_crime_types"] >= 3).astype(int)
    frequency_score = (feature_df["avg_days_between_offenses"] <= 45).astype(int)

    composite = volume_score + diversity_score + frequency_score
    feature_df["is_risk"] = (composite >= 2).astype(int)
    return feature_df


def train_model(feature_df):
    X = feature_df[["prior_case_count", "n_distinct_crime_types", "avg_days_between_offenses"]]
    y = feature_df["is_risk"]

    n_pos = y.sum()
    n_neg = len(y) - n_pos
    scale_pos_weight = n_neg / n_pos if n_pos > 0 else 1.0

    model = xgb.XGBClassifier(
        n_estimators=50,
        max_depth=3,
        learning_rate=0.3,
        min_child_weight=1,
        gamma=0,
        reg_lambda=1,
        scale_pos_weight=scale_pos_weight,
        tree_method="hist",
        eval_metric="logloss",
        n_jobs=1,
        random_state=42,
    )
    model.fit(X, y)
    return model, X


def get_risk_flags(records_path="records.json"):
    records = load_records(records_path)
    feature_df = build_features(records)
    feature_df = label_risk(feature_df)

    model, X = train_model(feature_df)
    predictions = model.predict(X)

    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(X)

    flags = []
    for i, row in feature_df.iterrows():
        if predictions[i] != 1:
            continue

        contributions = list(zip(X.columns, shap_values[i]))
        contributions.sort(key=lambda x: -abs(x[1]))

        top_factors = [
            {"factor": humanize_factor(name, row[name]), "impact": float(val)}
            for name, val in contributions[:3]
        ]

        flags.append({
            "accused_name": row["accused_name"],
            "flag": True,
            "top_factors": top_factors,
            "reviewed": False,
        })

    return {"n_flags": len(flags), "flags": flags}


def humanize_factor(name, value):
    labels = {
        "prior_case_count": f"{int(value)} prior case(s) on record",
        "n_distinct_crime_types": f"involved in {int(value)} distinct crime type(s)",
        "avg_days_between_offenses": f"avg. {value:.0f} days between offenses",
    }
    return labels.get(name, f"{name}={value}")


if __name__ == "__main__":
    result = get_risk_flags()
    print(f"Found {result['n_flags']} risk-flagged individuals (pending human review)")
    for f in result["flags"]:
        print(f"\n{f['accused_name']} — FLAGGED (reviewed: {f['reviewed']})")
        for factor in f["top_factors"]:
            print(f"   - {factor['factor']} (impact: {factor['impact']:+.3f})")