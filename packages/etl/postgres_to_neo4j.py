"""
Relational to Graph ETL — single source of truth for the Neo4j graph.
Rebuilds the Neo4j graph from the live PostgreSQL database (CaseMaster & CCTNS tables or fir_records fallback).

Node types written:
  (:Case)     — per FIR / CaseMaster record
  (:Accused)  — per Accused
  (:Victim)   — per Victim
  (:Employee) — per Police Officer
  (:Unit)     — per Police Station

Relationships written:
  (Accused)-[:ACCUSED_IN]->(Case)
  (Victim)-[:VICTIM_IN]->(Case)
  (Case)-[:REGISTERED_BY]->(Employee)
  (Case)-[:REGISTERED_AT]->(Unit)
  (Accused)-[:CO_ACCUSED]->(Accused)  [derived — both share the same case]
"""

import os
from decimal import Decimal
import psycopg2
from neo4j import GraphDatabase

PG_HOST = os.environ.get("PG_HOST", "localhost")
PG_PORT = os.environ.get("PG_PORT", "5432")
PG_DBNAME = os.environ.get("PG_DBNAME", "crime_intel")
PG_USER = os.environ.get("PG_USER", "postgres")
PG_PASSWORD = os.environ.get("PG_PASSWORD", "postgres")

NEO4J_URI = os.environ.get("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.environ.get("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.environ.get("NEO4J_PASSWORD", "password")


def get_pg_connection():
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


def sanitize_dict(d: dict) -> dict:
    clean = {}
    for k, v in d.items():
        if isinstance(v, Decimal):
            clean[k] = float(v)
        else:
            clean[k] = v
    return clean


def fetch_records_from_postgres():
    """Fetch CCTNS CaseMaster records joined with related entities, with fallback to fir_records."""
    conn = get_pg_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
            SELECT
                c."CaseMasterID",
                c."CrimeNo",
                c."CaseNo",
                c."CrimeRegisteredDate"::text AS date_filed,
                c.latitude::float AS latitude,
                c.longitude::float AS longitude,
                c."BriefFacts" AS case_notes,
                u."UnitName" AS police_station,
                sh."CrimeHeadName" AS crime_type,
                sm."CaseStatusName" AS status,
                a."AccusedName" AS accused_name,
                v."VictimName" AS victim_name,
                e."FirstName" AS investigating_officer
            FROM "CaseMaster" c
            LEFT JOIN "Unit" u ON c."PoliceStationID" = u."UnitID"
            LEFT JOIN "CrimeSubHead" sh ON c."CrimeMinorHeadID" = sh."CrimeSubHeadID"
            LEFT JOIN "CaseStatusMaster" sm ON c."CaseStatusID" = sm."CaseStatusID"
            LEFT JOIN "Accused" a ON c."CaseMasterID" = a."CaseMasterID"
            LEFT JOIN "Victim" v ON c."CaseMasterID" = v."CaseMasterID"
            LEFT JOIN "Employee" e ON c."PolicePersonID" = e."EmployeeID";
        """)
        cols = [d[0] for d in cur.description]
        rows = [sanitize_dict(dict(zip(cols, row))) for row in cur.fetchall()]
        cur.close()
        conn.close()
        if rows:
            return rows
    except Exception as e:
        conn.rollback()

    # Fallback to fir_records if CaseMaster is empty or missing
    try:
        cur.execute("""
            SELECT fir_number AS "CrimeNo", police_station, date_filed::text, crime_type,
                   status, latitude::float AS latitude, longitude::float AS longitude, accused_name,
                   victim_name, investigating_officer
            FROM fir_records;
        """)
    except Exception:
        conn.rollback()
        cur.execute("""
            SELECT fir_number AS "CrimeNo", police_station, date_filed::text, crime_type,
                   status, latitude::float AS latitude, longitude::float AS longitude, accused_name
            FROM fir_records;
        """)

    cols = [d[0] for d in cur.description]
    rows = [sanitize_dict(dict(zip(cols, row))) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return rows


def rebuild_graph(records):
    driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
    try:
        with driver.session() as session:
            for label in ("Case", "Accused", "Victim", "Employee", "Unit"):
                session.run(f"MATCH (n:{label}) DETACH DELETE n")

            case_accused_map: dict[str, list[str]] = {}

            for raw in records:
                r = sanitize_dict(raw)
                fir = str(r.get("CrimeNo") or r.get("fir_number") or "UNKNOWN")

                # --- Case node ---
                session.run("""
                    MERGE (c:Case {fir_number: $fir_number})
                    SET c.police_station = $police_station,
                        c.date_filed = $date_filed,
                        c.crime_type = $crime_type,
                        c.status = $status,
                        c.latitude = $latitude,
                        c.longitude = $longitude
                """, fir_number=fir, police_station=str(r.get("police_station", "Unknown PS")),
                     date_filed=str(r.get("date_filed", "")), crime_type=str(r.get("crime_type", "General")),
                     status=str(r.get("status", "open")), latitude=r.get("latitude"), longitude=r.get("longitude"))

                # --- Unit node ---
                station = r.get("police_station")
                if station:
                    session.run("""
                        MERGE (u:Unit {name: $station})
                        MERGE (c:Case {fir_number: $fir_number})
                        MERGE (c)-[:REGISTERED_AT]->(u)
                    """, station=str(station), fir_number=fir)

                # --- Accused node + ACCUSED_IN ---
                accused_name = str(r.get("accused_name") or "Unknown")
                session.run("""
                    MERGE (a:Accused {name: $accused_name})
                    MERGE (c:Case {fir_number: $fir_number})
                    MERGE (a)-[:ACCUSED_IN]->(c)
                """, accused_name=accused_name, fir_number=fir)

                case_accused_map.setdefault(fir, []).append(accused_name)

                # --- Victim node + VICTIM_IN ---
                victim_name = r.get("victim_name")
                if victim_name:
                    session.run("""
                        MERGE (v:Victim {name: $victim_name})
                        MERGE (c:Case {fir_number: $fir_number})
                        MERGE (v)-[:VICTIM_IN]->(c)
                    """, victim_name=str(victim_name), fir_number=fir)

                # --- Employee node + REGISTERED_BY ---
                officer = r.get("investigating_officer")
                if officer:
                    session.run("""
                        MERGE (e:Employee {name: $officer})
                        MERGE (c:Case {fir_number: $fir_number})
                        MERGE (c)-[:REGISTERED_BY]->(e)
                    """, officer=str(officer), fir_number=fir)

            # --- CO_ACCUSED (derived) ---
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

        driver.close()
        return {"status": "ok", "records_synced": len(records)}
    except Exception as e:
        driver.close()
        return {"status": "error", "stage": "neo4j_write", "detail": str(e)}


def run():
    print("Starting Relational-to-Graph ETL...")
    records = fetch_records_from_postgres()
    print(f"Fetched {len(records)} case records from PostgreSQL")
    result = rebuild_graph(records)
    if result["status"] == "ok":
        print(f"Synced {result['records_synced']} records from Postgres into Neo4j")
    else:
        print(f"ETL Warning: {result}")
    return result


if __name__ == "__main__":
    run()