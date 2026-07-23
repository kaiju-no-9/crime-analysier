---
tags:
  - backend
  - graph
  - database
  - etl
  - implementation
status: draft
created: 2026-07-09
updated: 2026-07-20
---

# 🕸️ Knowledge Graph Implementation

This note details the implementation logic for the Knowledge Graph aligned with the real Karnataka Police CCTNS schema. It includes the database setup (constraints/indexes), Cypher query templates, and the Python ETL logic (`packages/etl/postgres_to_neo4j.py`) to build the Neo4j graph nightly from PostgreSQL.

---

## 1. Neo4j Constraints & Indexes Setup

Before loading data, run these Cypher statements to ensure uniqueness and fast lookups:

```cypher
// ── Node Uniqueness Constraints ──

CREATE CONSTRAINT UNIQUE_case_id IF NOT EXISTS
FOR (c:Case) REQUIRE c.CaseMasterID IS UNIQUE;

CREATE CONSTRAINT UNIQUE_accused_id IF NOT EXISTS
FOR (a:Accused) REQUIRE a.AccusedMasterID IS UNIQUE;

CREATE CONSTRAINT UNIQUE_victim_id IF NOT EXISTS
FOR (v:Victim) REQUIRE v.VictimMasterID IS UNIQUE;

CREATE CONSTRAINT UNIQUE_complainant_id IF NOT EXISTS
FOR (cp:Complainant) REQUIRE cp.ComplainantID IS UNIQUE;

CREATE CONSTRAINT UNIQUE_employee_id IF NOT EXISTS
FOR (e:Employee) REQUIRE e.EmployeeID IS UNIQUE;

CREATE CONSTRAINT UNIQUE_unit_id IF NOT EXISTS
FOR (u:Unit) REQUIRE u.UnitID IS UNIQUE;

CREATE CONSTRAINT UNIQUE_court_id IF NOT EXISTS
FOR (ct:Court) REQUIRE ct.CourtID IS UNIQUE;

// ── Indexes ──

CREATE INDEX INDEX_case_crime_no IF NOT EXISTS
FOR (c:Case) ON (c.CrimeNo);

CREATE INDEX INDEX_case_crime_major_head IF NOT EXISTS
FOR (c:Case) ON (c.CrimeMajorHead);

CREATE INDEX INDEX_accused_name IF NOT EXISTS
FOR (a:Accused) ON (a.AccusedName);

CREATE INDEX INDEX_victim_name IF NOT EXISTS
FOR (v:Victim) ON (v.VictimName);

CREATE INDEX INDEX_employee_kgid IF NOT EXISTS
FOR (e:Employee) ON (e.KGID);

CREATE INDEX INDEX_unit_name IF NOT EXISTS
FOR (u:Unit) ON (u.UnitName);
```

---

## 2. Python ETL Implementation (`postgres_to_neo4j.py`)

This script extracts data from PostgreSQL (real CCTNS schema) and loads it into Neo4j using the official Python driver. It uses batched merge transactions for high performance.

```python
import os
import logging
import psycopg2
from psycopg2.extras import RealDictCursor
from neo4j import GraphDatabase

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# Config from env
PG_CONN_STR = os.getenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/crime_intel")
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "secret")


class GraphETL:
    def __init__(self):
        self.neo4j_driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))

    def close(self):
        self.neo4j_driver.close()

    def run(self):
        pg_conn = psycopg2.connect(PG_CONN_STR, cursor_factory=RealDictCursor)
        try:
            with pg_conn.cursor() as cur:
                # 1. Sync Nodes
                self.sync_cases(cur)
                self.sync_accused(cur)
                self.sync_victims(cur)
                self.sync_complainants(cur)
                self.sync_employees(cur)
                self.sync_units(cur)
                self.sync_courts(cur)

                # 2. Sync Relationships
                self.sync_accused_in(cur)
                self.sync_victim_in(cur)
                self.sync_complainant_in(cur)
                self.sync_case_registered_by(cur)
                self.sync_case_registered_at(cur)
                self.sync_case_tried_in(cur)
                self.sync_arrest_relationships(cur)
                self.sync_chargesheet_relationships(cur)

                # 3. Derived Relationships
                self.derive_co_accused_relationships()
        finally:
            pg_conn.close()

    # ── NODE SYNC LOGIC ──

    def sync_cases(self, cursor):
        logger.info("Syncing Case nodes...")
        cursor.execute("""
            SELECT
                cm.CaseMasterID,
                cm.CrimeNo,
                cm.CaseNo,
                cm.CrimeRegisteredDate,
                cm.latitude,
                cm.longitude,
                cm.IncidentFromDate,
                ch.CrimeGroupName AS CrimeMajorHead,
                csh.CrimeHeadName AS CrimeMinorHead,
                csm.CaseStatusName AS Status,
                cc.LookupValue AS CaseCategory,
                go.LookupValue AS Gravity
            FROM CaseMaster cm
            LEFT JOIN CrimeHead ch ON cm.CrimeMajorHeadID = ch.CrimeHeadID
            LEFT JOIN CrimeSubHead csh ON cm.CrimeMinorHeadID = csh.CrimeSubHeadID
            LEFT JOIN CaseStatusMaster csm ON cm.CaseStatusID = csm.CaseStatusID
            LEFT JOIN CaseCategory cc ON cm.CaseCategoryID = cc.CaseCategoryID
            LEFT JOIN GravityOffence go ON cm.GravityOffenceID = go.GravityOffenceID
        """)
        rows = cursor.fetchall()
        for row in rows:
            # Convert date objects to string for Neo4j compatibility
            for key in ['CrimeRegisteredDate', 'IncidentFromDate']:
                if row.get(key):
                    row[key] = str(row[key])

        query = """
        UNWIND $batch AS row
        MERGE (c:Case {CaseMasterID: row.CaseMasterID})
        SET c.CrimeNo = row.CrimeNo,
            c.CaseNo = row.CaseNo,
            c.CrimeRegisteredDate = row.CrimeRegisteredDate,
            c.latitude = row.latitude,
            c.longitude = row.longitude,
            c.CrimeMajorHead = row.CrimeMajorHead,
            c.CrimeMinorHead = row.CrimeMinorHead,
            c.Status = row.Status,
            c.CaseCategory = row.CaseCategory,
            c.Gravity = row.Gravity
        """
        self._write_batch(query, rows)

    def sync_accused(self, cursor):
        logger.info("Syncing Accused nodes...")
        cursor.execute("SELECT AccusedMasterID, AccusedName, AgeYear, GenderID, PersonID FROM Accused")
        rows = cursor.fetchall()

        query = """
        UNWIND $batch AS row
        MERGE (a:Accused {AccusedMasterID: row.AccusedMasterID})
        SET a.AccusedName = row.AccusedName,
            a.AgeYear = row.AgeYear,
            a.GenderID = row.GenderID,
            a.PersonID = row.PersonID
        """
        self._write_batch(query, rows)

    def sync_victims(self, cursor):
        logger.info("Syncing Victim nodes...")
        cursor.execute("SELECT VictimMasterID, VictimName, AgeYear, GenderID, VictimPolice FROM Victim")
        rows = cursor.fetchall()

        query = """
        UNWIND $batch AS row
        MERGE (v:Victim {VictimMasterID: row.VictimMasterID})
        SET v.VictimName = row.VictimName,
            v.AgeYear = row.AgeYear,
            v.GenderID = row.GenderID,
            v.VictimPolice = row.VictimPolice
        """
        self._write_batch(query, rows)

    def sync_complainants(self, cursor):
        logger.info("Syncing Complainant nodes...")
        cursor.execute("""
            SELECT cd.ComplainantID, cd.ComplainantName, cd.AgeYear, cd.GenderID,
                   om.OccupationName
            FROM ComplainantDetails cd
            LEFT JOIN OccupationMaster om ON cd.OccupationID = om.OccupationID
        """)
        rows = cursor.fetchall()

        query = """
        UNWIND $batch AS row
        MERGE (cp:Complainant {ComplainantID: row.ComplainantID})
        SET cp.ComplainantName = row.ComplainantName,
            cp.AgeYear = row.AgeYear,
            cp.GenderID = row.GenderID,
            cp.Occupation = row.OccupationName
        """
        self._write_batch(query, rows)

    def sync_employees(self, cursor):
        logger.info("Syncing Employee nodes...")
        cursor.execute("""
            SELECT e.EmployeeID, e.FirstName, e.KGID,
                   r.RankName, d.DesignationName
            FROM Employee e
            LEFT JOIN Rank r ON e.RankID = r.RankID
            LEFT JOIN Designation d ON e.DesignationID = d.DesignationID
        """)
        rows = cursor.fetchall()

        query = """
        UNWIND $batch AS row
        MERGE (e:Employee {EmployeeID: row.EmployeeID})
        SET e.FirstName = row.FirstName,
            e.KGID = row.KGID,
            e.RankName = row.RankName,
            e.DesignationName = row.DesignationName
        """
        self._write_batch(query, rows)

    def sync_units(self, cursor):
        logger.info("Syncing Unit nodes...")
        cursor.execute("""
            SELECT u.UnitID, u.UnitName, u.ParentUnit,
                   ut.UnitTypeName, ut.CityDistState,
                   d.DistrictName, s.StateName
            FROM Unit u
            LEFT JOIN UnitType ut ON u.TypeID = ut.UnitTypeID
            LEFT JOIN District d ON u.DistrictID = d.DistrictID
            LEFT JOIN State s ON u.StateID = s.StateID
            WHERE u.Active = 1
        """)
        rows = cursor.fetchall()

        query = """
        UNWIND $batch AS row
        MERGE (u:Unit {UnitID: row.UnitID})
        SET u.UnitName = row.UnitName,
            u.ParentUnit = row.ParentUnit,
            u.UnitTypeName = row.UnitTypeName,
            u.CityDistState = row.CityDistState,
            u.DistrictName = row.DistrictName,
            u.StateName = row.StateName
        """
        self._write_batch(query, rows)

    def sync_courts(self, cursor):
        logger.info("Syncing Court nodes...")
        cursor.execute("""
            SELECT c.CourtID, c.CourtName,
                   d.DistrictName, s.StateName
            FROM Court c
            LEFT JOIN District d ON c.DistrictID = d.DistrictID
            LEFT JOIN State s ON c.StateID = s.StateID
            WHERE c.Active = 1
        """)
        rows = cursor.fetchall()

        query = """
        UNWIND $batch AS row
        MERGE (ct:Court {CourtID: row.CourtID})
        SET ct.CourtName = row.CourtName,
            ct.DistrictName = row.DistrictName,
            ct.StateName = row.StateName
        """
        self._write_batch(query, rows)

    # ── RELATIONSHIP SYNC LOGIC ──

    def sync_accused_in(self, cursor):
        logger.info("Syncing ACCUSED_IN relationships...")
        cursor.execute("SELECT AccusedMasterID, CaseMasterID, PersonID FROM Accused")
        rows = cursor.fetchall()

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (a:Accused {AccusedMasterID: row.AccusedMasterID})
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MERGE (a)-[r:ACCUSED_IN]->(c)
            SET r.PersonID = row.PersonID
        """, rows)

    def sync_victim_in(self, cursor):
        logger.info("Syncing VICTIM_IN relationships...")
        cursor.execute("SELECT VictimMasterID, CaseMasterID FROM Victim")
        rows = cursor.fetchall()

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (v:Victim {VictimMasterID: row.VictimMasterID})
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MERGE (v)-[:VICTIM_IN]->(c)
        """, rows)

    def sync_complainant_in(self, cursor):
        logger.info("Syncing COMPLAINED_IN relationships...")
        cursor.execute("SELECT ComplainantID, CaseMasterID FROM ComplainantDetails")
        rows = cursor.fetchall()

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (cp:Complainant {ComplainantID: row.ComplainantID})
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MERGE (cp)-[:COMPLAINED_IN]->(c)
        """, rows)

    def sync_case_registered_by(self, cursor):
        logger.info("Syncing REGISTERED_BY relationships...")
        cursor.execute("""
            SELECT CaseMasterID, PolicePersonID
            FROM CaseMaster
            WHERE PolicePersonID IS NOT NULL
        """)
        rows = cursor.fetchall()

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MATCH (e:Employee {EmployeeID: row.PolicePersonID})
            MERGE (c)-[:REGISTERED_BY]->(e)
        """, rows)

    def sync_case_registered_at(self, cursor):
        logger.info("Syncing REGISTERED_AT relationships...")
        cursor.execute("""
            SELECT CaseMasterID, PoliceStationID
            FROM CaseMaster
            WHERE PoliceStationID IS NOT NULL
        """)
        rows = cursor.fetchall()

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MATCH (u:Unit {UnitID: row.PoliceStationID})
            MERGE (c)-[:REGISTERED_AT]->(u)
        """, rows)

    def sync_case_tried_in(self, cursor):
        logger.info("Syncing TRIED_IN relationships...")
        cursor.execute("""
            SELECT CaseMasterID, CourtID
            FROM CaseMaster
            WHERE CourtID IS NOT NULL
        """)
        rows = cursor.fetchall()

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MATCH (ct:Court {CourtID: row.CourtID})
            MERGE (c)-[:TRIED_IN]->(ct)
        """, rows)

    def sync_arrest_relationships(self, cursor):
        logger.info("Syncing arrest/surrender relationships...")
        cursor.execute("""
            SELECT
                ars.ArrestSurrenderID,
                ars.CaseMasterID,
                ars.AccusedMasterID,
                ars.ArrestSurrenderDate,
                ars.ArrestSurrenderTypeID,
                ars.IOID,
                ars.CourtID
            FROM ArrestSurrender ars
        """)
        rows = cursor.fetchall()
        for row in rows:
            if row.get('ArrestSurrenderDate'):
                row['ArrestSurrenderDate'] = str(row['ArrestSurrenderDate'])

        # Accused -> ARRESTED_FOR -> Case
        self._write_batch("""
            UNWIND $batch AS row
            MATCH (a:Accused {AccusedMasterID: row.AccusedMasterID})
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MERGE (a)-[r:ARRESTED_FOR]->(c)
            SET r.ArrestSurrenderDate = row.ArrestSurrenderDate,
                r.ArrestSurrenderTypeID = row.ArrestSurrenderTypeID
        """, [r for r in rows if r.get('AccusedMasterID')])

        # Arrest -> ARRESTED_BY -> Employee (IO)
        io_rows = [r for r in rows if r.get('IOID')]
        self._write_batch("""
            UNWIND $batch AS row
            MATCH (a:Accused {AccusedMasterID: row.AccusedMasterID})
            MATCH (e:Employee {EmployeeID: row.IOID})
            MERGE (a)-[r:ARRESTED_BY]->(e)
            SET r.ArrestSurrenderDate = row.ArrestSurrenderDate
        """, io_rows)

        # Arrest -> PRODUCED_BEFORE -> Court
        court_rows = [r for r in rows if r.get('CourtID')]
        self._write_batch("""
            UNWIND $batch AS row
            MATCH (a:Accused {AccusedMasterID: row.AccusedMasterID})
            MATCH (ct:Court {CourtID: row.CourtID})
            MERGE (a)-[r:PRODUCED_BEFORE]->(ct)
            SET r.ArrestSurrenderDate = row.ArrestSurrenderDate
        """, court_rows)

    def sync_chargesheet_relationships(self, cursor):
        logger.info("Syncing CHARGESHEETED_BY relationships...")
        cursor.execute("""
            SELECT CaseMasterID, PolicePersonID, csdate, cstype
            FROM ChargesheetDetails
            WHERE PolicePersonID IS NOT NULL
        """)
        rows = cursor.fetchall()
        for row in rows:
            if row.get('csdate'):
                row['csdate'] = str(row['csdate'])

        self._write_batch("""
            UNWIND $batch AS row
            MATCH (c:Case {CaseMasterID: row.CaseMasterID})
            MATCH (e:Employee {EmployeeID: row.PolicePersonID})
            MERGE (c)-[r:CHARGESHEETED_BY]->(e)
            SET r.csdate = row.csdate,
                r.cstype = row.cstype
        """, rows)

    # ── DERIVED RELATIONSHIPS ──

    def derive_co_accused_relationships(self):
        logger.info("Deriving CO_ACCUSED relationships...")
        # Link accused persons who appear in the same case
        query = """
        MATCH (a1:Accused)-[:ACCUSED_IN]->(c:Case)<-[:ACCUSED_IN]-(a2:Accused)
        WHERE a1.AccusedMasterID < a2.AccusedMasterID
        WITH a1, a2, COUNT(c) AS shared_cases
        MERGE (a1)-[r:CO_ACCUSED]-(a2)
        SET r.shared_case_count = shared_cases
        """
        with self.neo4j_driver.session() as session:
            session.run(query)

    # ── HELPER BATCH WRITER ──

    def _write_batch(self, cypher_query, rows, batch_size=1000):
        if not rows:
            return

        with self.neo4j_driver.session() as session:
            for i in range(0, len(rows), batch_size):
                batch = rows[i:i + batch_size]
                batch_dict = [dict(row) for row in batch]
                session.run(cypher_query, batch=batch_dict)


if __name__ == "__main__":
    etl = GraphETL()
    try:
        etl.run()
        logger.info("Graph ETL completed successfully!")
    except Exception as e:
        logger.error(f"Graph ETL failed: {e}", exc_info=True)
    finally:
        etl.close()
```

---

## 3. Cypher Traversal & Query Examples

These queries run within the Reasoning Layer to fetch complex relational data, using the real CCTNS entity names.

### Find All Accused in a Case (by CrimeNo)
```cypher
MATCH (a:Accused)-[:ACCUSED_IN]->(c:Case {CrimeNo: $crime_no})
RETURN a.AccusedMasterID, a.AccusedName, a.AgeYear, a.GenderID, a.PersonID
ORDER BY a.PersonID
```

### Find Co-Accused Network (Up to 2 hops)
```cypher
MATCH (a:Accused {AccusedMasterID: $accused_id})-[:CO_ACCUSED*1..2]-(associate:Accused)
WHERE associate.AccusedMasterID <> $accused_id
RETURN DISTINCT associate.AccusedMasterID, associate.AccusedName,
       SIZE([(associate)-[:ACCUSED_IN]->(c) | c]) AS total_cases
LIMIT 50
```

### Find All Cases at a Police Station
```cypher
MATCH (c:Case)-[:REGISTERED_AT]->(u:Unit {UnitID: $unit_id})
RETURN c.CaseMasterID, c.CrimeNo, c.CrimeMajorHead, c.CrimeMinorHead,
       c.Status, c.CrimeRegisteredDate
ORDER BY c.CrimeRegisteredDate DESC
LIMIT 50
```

### Shortest Path Between Two Accused Persons
```cypher
MATCH p = shortestPath(
  (a1:Accused {AccusedMasterID: $accused_id_1})-[:CO_ACCUSED|ACCUSED_IN*..6]-(a2:Accused {AccusedMasterID: $accused_id_2})
)
RETURN p
```

### Case Network — All Entities Connected to a Case
```cypher
MATCH (c:Case {CaseMasterID: $case_id})
OPTIONAL MATCH (accused:Accused)-[:ACCUSED_IN]->(c)
OPTIONAL MATCH (victim:Victim)-[:VICTIM_IN]->(c)
OPTIONAL MATCH (comp:Complainant)-[:COMPLAINED_IN]->(c)
OPTIONAL MATCH (c)-[:REGISTERED_BY]->(officer:Employee)
OPTIONAL MATCH (c)-[:REGISTERED_AT]->(station:Unit)
OPTIONAL MATCH (c)-[:TRIED_IN]->(court:Court)
RETURN c, collect(DISTINCT accused) AS accused_list,
       collect(DISTINCT victim) AS victim_list,
       collect(DISTINCT comp) AS complainant_list,
       officer, station, court
```

### Louvain Community Detection (Criminal Network Clusters)
Uses the Neo4j Graph Data Science (GDS) library:

```cypher
// 1. Project the graph
CALL gds.graph.project(
  'criminalNetwork',
  ['Accused', 'Case'],
  {
    CO_ACCUSED: {type: 'CO_ACCUSED', orientation: 'UNDIRECTED'},
    ACCUSED_IN: {type: 'ACCUSED_IN', orientation: 'UNDIRECTED'}
  }
) YIELD graphName, nodeCount, relationshipCount;

// 2. Stream the Louvain algorithm results
CALL gds.louvain.stream('criminalNetwork')
YIELD nodeId, communityId
WITH gds.util.asNode(nodeId) AS node, communityId
WHERE 'Accused' IN labels(node)
RETURN node.AccusedName AS accused_name, node.AccusedMasterID AS accused_id, communityId
ORDER BY communityId ASC;
```

### Betweenness Centrality — Find Key Connectors
```cypher
CALL gds.betweenness.stream('criminalNetwork')
YIELD nodeId, score
WITH gds.util.asNode(nodeId) AS node, score
WHERE 'Accused' IN labels(node) AND score > 0
RETURN node.AccusedName AS accused_name, node.AccusedMasterID AS accused_id, score
ORDER BY score DESC
LIMIT 20;
```

### Investigating Officer Caseload
```cypher
MATCH (c:Case)-[:REGISTERED_BY]->(e:Employee {EmployeeID: $employee_id})
RETURN e.FirstName, e.RankName, e.DesignationName,
       COUNT(c) AS total_cases,
       collect(DISTINCT c.CrimeMajorHead) AS crime_types,
       collect(DISTINCT c.Status) AS case_statuses
```

---

## Related Notes

- [[Data Model]] — Holds the schema description of the Neo4j nodes/relationships.
- [[AI & ML Pipeline]] — Where graph algorithms (centrality, Louvain) are evaluated conceptually.
- [[Tech Stack]] — Details why Neo4j is chosen over SQL joins for traversal queries.
