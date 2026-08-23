"""
Text-to-SQL Pipeline — Natural language queries translated to PostgreSQL SQL against the CCTNS schema.
"""
import os
import json
import re
import psycopg2
from openai import OpenAI

_client = None

def get_client():
    global _client
    if _client is None:
        _client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=os.environ.get("OPENROUTER_API_KEY"),
        )
    return _client

DB_CONFIG = {
    "host": os.environ.get("PG_HOST", "localhost"),
    "port": os.environ.get("PG_PORT", "5432"),
    "dbname": os.environ.get("PG_DBNAME", "crime_intel"),
    "user": os.environ.get("PG_USER", "postgres"),
    "password": os.environ.get("PG_PASSWORD", "postgres"),
}

SCHEMA = """
Primary Table: "CaseMaster"
Columns:
  "CaseMasterID" INT PRIMARY KEY,
  "CrimeNo" VARCHAR UNIQUE (18-digit structured crime number, e.g. 104430006202600001),
  "CaseNo" VARCHAR (e.g. '1/2026'),
  "CrimeRegisteredDate" DATE,
  "PolicePersonID" INT (FK to Employee),
  "PoliceStationID" INT (FK to Unit),
  "CaseCategoryID" INT (FK to CaseCategory),
  "GravityOffenceID" INT (FK to GravityOffence),
  "CrimeMajorHeadID" INT (FK to CrimeHead),
  "CrimeMinorHeadID" INT (FK to CrimeSubHead),
  "CaseStatusID" INT (FK to CaseStatusMaster),
  "CourtID" INT (FK to Court),
  "latitude" DECIMAL,
  "longitude" DECIMAL,
  "BriefFacts" TEXT

Related Tables:
- "Accused" ("AccusedMasterID", "CaseMasterID", "AccusedName", "AgeYear", "GenderID", "PersonID")
- "Victim" ("VictimMasterID", "CaseMasterID", "VictimName", "AgeYear", "GenderID")
- "Unit" ("UnitID", "UnitName", "TypeID", "DistrictID", "StateID")
- "CrimeHead" ("CrimeHeadID", "CrimeGroupName")
- "CrimeSubHead" ("CrimeSubHeadID", "CrimeHeadID", "CrimeHeadName")
- "CaseStatusMaster" ("CaseStatusID", "CaseStatusName")
- "fir_records" (fir_number, police_station, date_filed, crime_type, status, latitude, longitude, accused_name, case_notes)
"""


def get_conn():
    conn_str = os.getenv("DATABASE_URL")
    if conn_str:
        return psycopg2.connect(conn_str)
    return psycopg2.connect(**DB_CONFIG)


def setup_table():
    try:
        conn = get_conn()
        cur = conn.cursor()
        cur.execute("""
            CREATE TABLE IF NOT EXISTS fir_records (
                fir_number TEXT PRIMARY KEY,
                police_station TEXT,
                date_filed DATE,
                crime_type TEXT,
                status TEXT,
                latitude FLOAT,
                longitude FLOAT,
                accused_name TEXT,
                case_notes TEXT
            );
        """)
        conn.commit()
        cur.close()
        conn.close()
    except Exception as e:
        print(f"[Text-to-SQL Warning] Table setup skipped: {e}")


def load_data(records_path="records.json"):
    try:
        if not os.path.exists(records_path):
            records_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "records.json")
        if not os.path.exists(records_path):
            return

        with open(records_path) as f:
            records = json.load(f)
        conn = get_conn()
        cur = conn.cursor()
        cur.execute("TRUNCATE fir_records;")
        for r in records:
            cur.execute("""
                INSERT INTO fir_records (fir_number, police_station, date_filed, crime_type, status, latitude, longitude, accused_name, case_notes)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT (fir_number) DO NOTHING;
            """, (r["fir_number"], r["police_station"], r["date_filed"], r["crime_type"],
                  r["status"], r["latitude"], r["longitude"], r["accused_name"], r.get("case_notes", "")))
        conn.commit()
        cur.close()
        conn.close()
        print(f"Loaded {len(records)} fallback records into Postgres")
    except Exception as e:
        print(f"[Text-to-SQL Warning] Load data skipped: {e}")


def generate_sql(question):
    prompt = f"""You are a SQL generator for a crime database. Given this schema:
{SCHEMA}
Write a SINGLE PostgreSQL SELECT query (read-only) to answer:
"{question}"
Rules:
- Only SELECT statements, never INSERT/UPDATE/DELETE/DROP
- Use LIMIT 20 unless the question asks for a count/aggregate
- You can query "CaseMaster" (with JOINs to "Accused", "Unit", "CrimeSubHead") OR "fir_records"
- Output ONLY the raw SQL, no explanation, no markdown fences
SQL:"""
    response = get_client().chat.completions.create(
        model=os.environ.get("OPENROUTER_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"),
        messages=[{"role": "user", "content": prompt}],
    )
    sql = response.choices[0].message.content.strip()
    sql = re.sub(r"^```sql|```$", "", sql, flags=re.MULTILINE).strip()
    return sql


def is_safe(sql):
    lowered = sql.lower().strip()
    forbidden = ["insert", "update", "delete", "drop", "alter", "truncate",
                 "grant", "revoke", "create", "--", "/*", ";--"]

    if not lowered.startswith("select"):
        return False
    if any(word in lowered for word in forbidden):
        return False

    stripped = lowered.rstrip(";").rstrip()
    if ";" in stripped:
        return False

    # allow known tables
    allowed_tables = ["casemaster", "accused", "victim", "unit", "crimehead", "crimesubhead", "casestatusmaster", "fir_records"]
    if not any(t in lowered for t in allowed_tables):
        return False

    return True


def run_query(sql):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(sql)
    cols = [desc[0] for desc in cur.description]
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return [dict(zip(cols, row)) for row in rows]


def build_answer_prompt(question, results):
    rows_block = "\n".join(json.dumps(row, default=str) for row in results[:20])
    return f"""You are a police records assistant. Answer the question using
ONLY the data rows below — do not add any name, number, or fact that
is not literally present in these rows. If a row has a fir_number or CrimeNo or CaseNo,
cite it in the form (Source: <id>) next to the claim it supports.

Data rows:
{rows_block}

Question: {question}

Write a short, natural-language answer. Every specific value you state
must come directly from the rows above.
Answer:"""


def has_grounded_values(answer_text, results):
    if not results:
        return False

    sources = set()
    for row in results:
        for k in ["fir_number", "CrimeNo", "CaseNo", "caseNo", "crimeNo"]:
            if row.get(k):
                sources.add(str(row[k]))

    if sources:
        return any(f"(Source: {fid})" in answer_text for fid in sources) or any(fid in answer_text for fid in sources)

    candidate_values = set()
    for row in results:
        for v in row.values():
            if isinstance(v, str) and len(v) > 1:
                candidate_values.add(v)
            elif isinstance(v, (int, float)):
                candidate_values.add(str(v))
    return any(val in answer_text for val in candidate_values)


def call_llm(prompt):
    api_key = os.environ.get("OPENROUTER_API_KEY")
    if not api_key or api_key == "your_key":
        return None
    try:
        response = get_client().chat.completions.create(
            model=os.environ.get("OPENROUTER_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"),
            messages=[{"role": "user", "content": prompt}],
            timeout=5.0
        )
        raw = response.choices[0].message.content.strip()
        return raw.split("<|")[0]
    except Exception as e:
        print(f"[Text-to-SQL Warning] LLM call failed: {e}")
        return None


def synthesize_answer(question, results):
    if not results:
        return "No matching records were found.", []

    prompt = build_answer_prompt(question, results)
    answer = call_llm(prompt)

    if not answer:
        sources = [str(r.get("fir_number") or r.get("CrimeNo") or r.get("CaseNo")) for r in results if r.get("fir_number") or r.get("CrimeNo") or r.get("CaseNo")]
        return f"Executed SQL query and retrieved {len(results)} matching row(s).", sources

    sources = [str(r.get("fir_number") or r.get("CrimeNo") or r.get("CaseNo")) for r in results if r.get("fir_number") or r.get("CrimeNo") or r.get("CaseNo")]
    return answer, sources


def answer_query(question):
    try:
        sql = generate_sql(question)
        if not is_safe(sql):
            return {"error": "Generated SQL failed safety validation", "sql": sql}

        results = run_query(sql)
        answer, sources = synthesize_answer(question, results)

        return {
            "sql": sql,
            "results": results,
            "n_results": len(results),
            "answer": answer,
            "sources": sources,
        }
    except Exception as e:
        return {"error": f"SQL execution error: {e}"}


if __name__ == "__main__":
    setup_table()
    load_data("records.json")
    result = answer_query("How many theft cases were filed at MG Road PS?")
    print("SQL:", result.get("sql"))
    print("Answer:", result.get("answer"))
