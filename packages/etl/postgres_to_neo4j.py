"""
Relational to Graph ETL — single source of truth for the Neo4j graph.
Rebuilds the Neo4j graph from the live fir_records table in Postgres
(rather than from the source records.json), so the graph always
reflects whatever is currently the transactional source of truth.
text_to_cypher.py delegates to this module rather than doing its own
independent load, so there's only one write path into Neo4j.

Node types written:
  (:Case)     — one per FIR record
  (:Accused)  — per accused_name
  (:Victim)   — per victim_name (if present in seed data)
  (:Employee) — per investigating_officer (if present in seed data)

Relationships written:
  (Accused)-[:ACCUSED_IN]->(Case)
  (Victim)-[:VICTIM_IN]->(Case)
  (Case)-[:REGISTERED_BY]->(Employee)
  (Accused)-[:CO_ACCUSED]->(Accused)  [derived — both share the same case]

TODO: Once the full CCTNS 20-table schema is seeded into Postgres (replacing
the flat fir_records table), extend fetch_records_from_postgres() to JOIN
the CaseMaster, Victim, Employee, Unit, Court, and ArrestSurrender tables
and build the complete graph as specified in Data Model.md.
"""

import os
import psycopg2
from neo4j import GraphDatabase

PG_CONFIG = {
    "host": os.environ.get("PG_HOST", "localhost"),
    "port": os.environ.get("PG_PORT", "5432"),
    "dbname": os.environ.get("PG_DBNAME", "postgres"),
    "user": os.environ.get("PG_USER", "postgres"),
    "password": os.environ.get("PG_PASSWORD", "crimepass123"),
}

NEO4J_URI = os.environ.get("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.environ.get("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.environ.get("NEO4J_PASSWORD", "crimepass123")



def fetch_records_from_postgres():
    """Fetch records; falls back to base columns if extended columns are absent."""
    conn = psycopg2.connect(**PG_CONFIG)
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT fir_number, police_station, date_filed, crime_type,
                   status, latitude, longitude, accused_name,
                   victim_name, investigating_officer
            FROM fir_records;
        """)
    except Exception:
        # Fallback: extended columns not present — use base schema
        conn.rollback()
        cur.execute("""
            SELECT fir_number, police_station, date_filed, crime_type,
                   status, latitude, longitude, accused_name
            FROM fir_records;
        """)
    cols = [d[0] for d in cur.description]
    rows = [dict(zip(cols, row)) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return rows


def rebuild_graph(records):
    driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
    try:
        with driver.session() as session:
            # Scoped delete: only known node labels — preserves any future
            # node types added by other modules without wiping the whole graph.
            for label in ("Case", "Accused", "Victim", "Employee"):
                session.run(f"MATCH (n:{label}) DETACH DELETE n")

            # Track accused per case for CO_ACCUSED derivation
            case_accused_map: dict[str, list[str]] = {}

            for r in records:
                fir = r["fir_number"]

                # --- Case node ---
                session.run("""
                    MERGE (c:Case {fir_number: $fir_number})
                    SET c.police_station = $police_station,
                        c.date_filed = $date_filed,
                        c.crime_type = $crime_type,
                        c.status = $status,
                        c.latitude = $latitude,
                        c.longitude = $longitude
                """, fir_number=fir, police_station=r["police_station"],
                     date_filed=str(r["date_filed"]), crime_type=r["crime_type"],
                     status=r["status"], latitude=r["latitude"], longitude=r["longitude"])

                # --- Accused node + ACCUSED_IN ---
                accused_name = r.get("accused_name") or "Unknown"
                session.run("""
                    MERGE (a:Accused {name: $accused_name})
                    MERGE (c:Case {fir_number: $fir_number})
                    MERGE (a)-[:ACCUSED_IN]->(c)
                """, accused_name=accused_name, fir_number=fir)

                case_accused_map.setdefault(fir, []).append(accused_name)

                # --- Victim node + VICTIM_IN (optional column) ---
                victim_name = r.get("victim_name")
                if victim_name:
                    session.run("""
                        MERGE (v:Victim {name: $victim_name})
                        MERGE (c:Case {fir_number: $fir_number})
                        MERGE (v)-[:VICTIM_IN]->(c)
                    """, victim_name=victim_name, fir_number=fir)

                # --- Employee node + REGISTERED_BY (optional column) ---
                officer = r.get("investigating_officer")
                if officer:
                    session.run("""
                        MERGE (e:Employee {name: $officer})
                        MERGE (c:Case {fir_number: $fir_number})
                        MERGE (c)-[:REGISTERED_BY]->(e)
                    """, officer=officer, fir_number=fir)

            # --- CO_ACCUSED (derived): accused who share a case ---
            # For each case with multiple accused, create bidirectional edges.
            for fir, accused_list in case_accused_map.items():
                unique_accused = list(set(accused_list))
                for i in range(len(unique_accused)):
                    for j in range(i + 1, len(unique_accused)):
                        session.run("""
                            MATCH (a1:Accused {name: $name1})
                            MATCH (a2:Accused {name: $name2})
                            MERGE (a1)-[:CO_ACCUSED]->(a2)
                            MERGE (a2)-[:CO_ACCUSED]->(a1)
                        """, name1=unique_accused[i], name2=unique_accused[j])

    finally:
        driver.close()


def run():
    """Entry point -- what a nightly Celery task or /etl endpoint would call."""
    try:
        records = fetch_records_from_postgres()
    except Exception as e:
        return {"status": "error", "stage": "postgres_fetch", "detail": str(e)}

    try:
        rebuild_graph(records)
    except Exception as e:
        return {"status": "error", "stage": "neo4j_write", "detail": str(e)}

    return {"status": "ok", "records_synced": len(records)}


if __name__ == "__main__":
    result = run()
    if result["status"] == "ok":
        print(f"Synced {result['records_synced']} records from Postgres into Neo4j")
    else:
        print(f"Sync failed at {result['stage']}: {result['detail']}")