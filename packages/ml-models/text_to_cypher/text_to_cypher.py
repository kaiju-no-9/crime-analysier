"""
Text-to-Cypher — Translates natural language queries to Cypher for Neo4j.
Graph loading is delegated to postgres_to_neo4j.py (single source of truth).
"""

import os
import re
from neo4j import GraphDatabase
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

NEO4J_URI = os.environ.get("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.environ.get("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.environ.get("NEO4J_PASSWORD", "password")

GRAPH_SCHEMA = """
Nodes:
  (:Case {fir_number, police_station, date_filed, crime_type, status, latitude, longitude})
  (:Accused {name})
  (:Victim {name})
  (:Employee {name})
  (:Unit {name})

Relationships:
  (:Accused)-[:ACCUSED_IN]->(:Case)
  (:Victim)-[:VICTIM_IN]->(:Case)
  (:Case)-[:REGISTERED_BY]->(:Employee)
  (:Case)-[:REGISTERED_AT]->(:Unit)
  (:Accused)-[:CO_ACCUSED]->(:Accused)
"""

def get_driver():
    return GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))


def load_graph():
    from postgres_to_neo4j import run as sync_from_postgres
    return sync_from_postgres()


def generate_cypher(question):
    prompt = f"""You are a Cypher query generator for Neo4j. Given this schema:
{GRAPH_SCHEMA}

Write a SINGLE read-only Cypher query to answer:
"{question}"

Rules:
- Only MATCH/RETURN/WITH/WHERE, never CREATE/DELETE/SET/MERGE
- Output ONLY the raw Cypher query wrapped in a code block, nothing else, no reasoning, no explanation.

```cypher
<your query here>
```"""
    response = get_client().chat.completions.create(
        model=os.environ.get("OPENROUTER_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"),
        messages=[{"role": "user", "content": prompt}],
    )
    raw = response.choices[0].message.content.strip()
    raw = raw.split("<|")[0]

    fence_match = re.search(r"```(?:cypher)?\s*(.*?)```", raw, re.DOTALL)
    if fence_match:
        cypher = fence_match.group(1).strip()
    else:
        keyword_match = re.search(r"\b(MATCH|OPTIONAL MATCH|WITH|CALL|UNWIND)\b", raw, re.IGNORECASE)
        cypher = raw[keyword_match.start():].strip() if keyword_match else raw

    return cypher


def is_safe(cypher):
    lowered = cypher.lower()
    forbidden = ["create", "delete", "set", "merge", "remove", "drop"]
    return not any(word in lowered for word in forbidden)


def run_cypher(cypher):
    driver = get_driver()
    try:
        with driver.session() as session:
            result = session.run(cypher)
            return [record.data() for record in result]
    finally:
        driver.close()


def answer_query(question):
    try:
        cypher = generate_cypher(question)
        if not is_safe(cypher):
            return {"error": "Generated Cypher failed safety validation", "cypher": cypher}

        results = run_cypher(cypher)
        return {"cypher": cypher, "results": results, "n_results": len(results)}
    except Exception as e:
        return {"error": f"Cypher execution error: {e}"}


if __name__ == "__main__":
    load_graph()
    result = answer_query("Which accused are linked to more than 2 cases?")
    print("Cypher:", result.get("cypher"))
    print("Results:", result.get("results")[:10] if result.get("results") else result)
