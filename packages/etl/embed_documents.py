"""
Document Embedder & pgvector Ingestion Pipeline
Converts raw case facts (CaseMaster.BriefFacts) and chargesheets into 384-dim
vector embeddings using sentence-transformers, and persists them directly into
PostgreSQL pgvector (case_documents table) as well as the embeddings.json store fallback.
"""

import json
import os
import uuid
import numpy as np
import psycopg2
from sentence_transformers import SentenceTransformer

MODEL_NAME = "all-MiniLM-L6-v2"
STORE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "embeddings.json")

# Database configuration from env
PG_HOST = os.getenv("PG_HOST", "localhost")
PG_PORT = os.getenv("PG_PORT", "5432")
PG_DBNAME = os.getenv("PG_DBNAME", "crime_intel")
PG_USER = os.getenv("PG_USER", "postgres")
PG_PASSWORD = os.getenv("PG_PASSWORD", "postgres")

_model = None


def get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


def chunk_text(text, chunk_size=512, overlap=50):
    if not text:
        return []
    words = text.split()
    if len(words) <= chunk_size:
        return [text]
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunks.append(" ".join(words[start:end]))
        start = end - overlap
    return chunks


def get_pg_connection():
    try:
        conn_str = os.getenv("DATABASE_URL")
        if conn_str:
            return psycopg2.connect(conn_str)
        return psycopg2.connect(
            host=PG_HOST,
            port=PG_PORT,
            dbname=PG_DBNAME,
            user=PG_USER,
            password=PG_PASSWORD
        )
    except Exception as e:
        print(f"Warning: PostgreSQL connection failed: {e}")
        return None


def embed_and_store_pg():
    """Extract from Postgres CaseMaster, transform, and load into pgvector case_documents table."""
    conn = get_pg_connection()
    if not conn:
        print("PostgreSQL connection unavailable for pgvector embedding.")
        return None

    model = get_model()
    cursor = conn.cursor()

    try:
        # Fetch cases with briefFacts
        cursor.execute('SELECT "CaseMasterID", "CrimeNo", "BriefFacts" FROM "CaseMaster" WHERE "BriefFacts" IS NOT NULL;')
        cases = cursor.fetchall()

        if not cases:
            print("No cases with BriefFacts found in CaseMaster.")
            return {"cases_processed": 0, "chunks_embedded": 0}

        pg_store = []
        chunks_embedded = 0

        # Ensure vector extension exists
        cursor.execute('CREATE EXTENSION IF NOT EXISTS vector;')

        for case_id, crime_no, brief_facts in cases:
            chunks = chunk_text(brief_facts)
            for idx, chunk in enumerate(chunks):
                embedding = model.encode(chunk).tolist()
                doc_id = f"doc_{case_id}_{idx}"

                # Insert/Upsert into case_documents table
                cursor.execute("""
                    INSERT INTO "case_documents" (doc_id, case_master_id, crime_no, text_chunk, embedding, chunk_index, source_type, created_at)
                    VALUES (%s, %s, %s, %s, %s::vector, %s, %s, NOW())
                    ON CONFLICT (doc_id) DO UPDATE SET
                        text_chunk = EXCLUDED.text_chunk,
                        embedding = EXCLUDED.embedding;
                """, (doc_id, case_id, crime_no, chunk, str(embedding), idx, 'brief_facts'))

                pg_store.append({
                    "fir_number": crime_no,
                    "chunk": chunk,
                    "embedding": embedding
                })
                chunks_embedded += 1

        conn.commit()

        # Update local JSON file fallback
        with open(STORE_PATH, "w") as f:
            json.dump(pg_store, f)

        print(f"✅ Ingested {chunks_embedded} vector embeddings into PostgreSQL pgvector table 'case_documents'.")
        return {"cases_processed": len(cases), "chunks_embedded": chunks_embedded}
    except Exception as e:
        conn.rollback()
        print(f"Error during pgvector ingestion: {e}")
        return None
    finally:
        cursor.close()
        conn.close()


def embed_records(records_path):
    """Fallback: Embed directly from JSON file if PG is unavailable or for offline testing."""
    result = embed_and_store_pg()
    if result:
        return result

    print("Falling back to file-based JSON embedding...")
    with open(records_path) as f:
        records = json.load(f)

    model = get_model()
    store = []

    for rec in records:
        text = rec.get("case_notes", "")
        if not text:
            continue
        for chunk in chunk_text(text):
            embedding = model.encode(chunk).tolist()
            store.append({
                "fir_number": rec.get("fir_number", rec.get("crime_no", "1/2026")),
                "chunk": chunk,
                "embedding": embedding,
            })

    with open(STORE_PATH, "w") as f:
        json.dump(store, f)

    return {"records_processed": len(records), "chunks_embedded": len(store)}


def load_embeddings():
    if not os.path.exists(STORE_PATH):
        return []
    with open(STORE_PATH) as f:
        return json.load(f)


if __name__ == "__main__":
    default_source = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "ml-models", "rag", "records.json")
    res = embed_records(default_source)
    print(json.dumps(res, indent=2))
