"""
RAG Pipeline — pgvector PostgreSQL store with in-memory fallback.

Ingest & Retrieve:
1. Searches PostgreSQL pgvector (case_documents table) using cosine distance operator (<=>).
2. Falls back to precomputed embeddings.json or in-memory vector store if PostgreSQL is offline.
3. Citation-enforced answer generation via OpenRouter LLM.
"""

import os
import json
import numpy as np
import psycopg2
from sentence_transformers import SentenceTransformer

MODEL_NAME = "all-MiniLM-L6-v2"
TOP_K = 5

_model = None
_store = []  # Fallback in-memory list of {"fir_number": ..., "text": ..., "embedding": np.array}

# Database configuration from env
PG_HOST = os.getenv("PG_HOST", "localhost")
PG_PORT = os.getenv("PG_PORT", "5432")
PG_DBNAME = os.getenv("PG_DBNAME", "crime_intel")
PG_USER = os.getenv("PG_USER", "postgres")
PG_PASSWORD = os.getenv("PG_PASSWORD", "postgres")


def get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


def chunk_text(text, chunk_size=512, overlap=50):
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
        return None


def _etl_embeddings_path():
    return os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "..", "..", "etl", "embeddings.json"
    )


def _load_precomputed_embeddings():
    path = _etl_embeddings_path()
    if not os.path.exists(path):
        return None
    try:
        with open(path) as f:
            raw = json.load(f)
        store = []
        for item in raw:
            store.append({
                "fir_number": item["fir_number"],
                "text": item["chunk"],
                "embedding": np.array(item["embedding"], dtype=np.float32),
            })
        print(f"[RAG] Loaded {len(store)} precomputed chunks from ETL embeddings.json")
        return store
    except Exception as e:
        print(f"[RAG] Could not load precomputed embeddings ({e}), falling back to in-memory")
        return None


def ingest_records(records_path="records.json"):
    global _store
    precomputed = _load_precomputed_embeddings()
    if precomputed is not None:
        _store = precomputed
        return

    # Fallback: compute in-memory
    if not os.path.exists(records_path):
        records_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "records.json")

    model = get_model()
    if os.path.exists(records_path):
        with open(records_path) as f:
            records = json.load(f)

        _store = []
        for rec in records:
            text = rec.get("case_notes", "")
            if not text:
                continue
            for chunk in chunk_text(text):
                emb = model.encode(chunk)
                _store.append({"fir_number": rec.get("fir_number", "1/2026"), "text": chunk, "embedding": emb})

        print(f"[RAG] Ingested {len(_store)} chunks in-memory from {len(records)} records")


def retrieve_pgvector(query, top_k=TOP_K, min_sim=0.25):
    """Retrieve top-k relevant document chunks directly from PostgreSQL pgvector table."""
    conn = get_pg_connection()
    if not conn:
        return None

    try:
        model = get_model()
        q_emb = model.encode(query).tolist()

        cursor = conn.cursor()
        # Cosine distance operator (<=>). Similarity = 1 - distance
        cursor.execute("""
            SELECT crime_no, text_chunk, 1 - (embedding <=> %s::vector) AS similarity
            FROM case_documents
            ORDER BY embedding <=> %s::vector
            LIMIT %s;
        """, (str(q_emb), str(q_emb), top_k))

        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        if not rows:
            return None

        results = []
        for crime_no, chunk_text, similarity in rows:
            if similarity >= min_sim:
                results.append({
                    "fir_number": crime_no,
                    "text": chunk_text,
                    "similarity": float(similarity)
                })
        return results
    except Exception as e:
        print(f"[RAG Warning] pgvector query failed ({e}), falling back to in-memory search.")
        if conn:
            conn.close()
        return None


def retrieve(query, top_k=TOP_K, min_sim=0.25):
    # Try pgvector search first
    pg_results = retrieve_pgvector(query, top_k=top_k, min_sim=min_sim)
    if pg_results is not None and len(pg_results) > 0:
        return pg_results

    # Fallback to in-memory cosine search
    if not _store:
        ingest_records()

    model = get_model()
    q_emb = model.encode(query)

    scored = []
    for item in _store:
        sim = np.dot(q_emb, item["embedding"]) / (
            np.linalg.norm(q_emb) * np.linalg.norm(item["embedding"])
        )
        if sim >= min_sim:
            scored.append((sim, item))

    scored.sort(key=lambda x: -x[0])
    return [
        {"fir_number": item["fir_number"], "text": item["text"], "similarity": float(sim)}
        for sim, item in scored[:top_k]
    ]


def build_prompt(query, retrieved_chunks):
    context_block = "\n\n".join(
        f"[Source: {c['fir_number']}]\n{c['text']}" for c in retrieved_chunks
    )
    return f"""You are a police records assistant. Answer using ONLY the context below.
Every factual claim MUST end with a citation in the form (Source: <fir_number>).
If the context doesn't contain the answer, say so explicitly.

Context:
{context_block}

Question: {query}

Answer (with citations):"""


def has_valid_citations(answer_text, retrieved_chunks):
    valid_ids = {c["fir_number"] for c in retrieved_chunks}
    return any(f"(Source: {fid})" in answer_text for fid in valid_ids)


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


def call_llm(prompt):
    api_key = os.environ.get("OPENROUTER_API_KEY")
    if not api_key or api_key == "your_key":
        return None
    try:
        response = get_client().chat.completions.create(
            model=os.environ.get("OPENROUTER_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"),
            messages=[{"role": "user", "content": prompt}],
            timeout=30.0
        )
        raw = response.choices[0].message.content
        return raw.split("<|")[0]  # strip any leaked reasoning tokens
    except Exception as e:
        print(f"[RAG Warning] OpenRouter API call failed: {e}")
        return None


def answer_query(query):
    chunks = retrieve(query)
    if not chunks:
        return {"answer": "No relevant records found in crime intelligence database.", "sources": []}

    prompt = build_prompt(query, chunks)
    answer = call_llm(prompt)

    if not answer:
        # No LLM available — return honest "retrieved but no summary" message
        sources = list(dict.fromkeys([c["fir_number"] for c in chunks]))
        top = chunks[0]
        answer = (
            f"Retrieved {len(chunks)} related record(s) from the crime database "
            f"(e.g. {top['fir_number']}), "
            f"but no language model is configured to summarize them. "
            f"Set OPENROUTER_API_KEY to enable full natural-language answers."
        )
        return {"answer": answer, "sources": sources}

    if not has_valid_citations(answer, chunks):
        stricter = prompt + "\n\nReminder: cite (Source: <fir_number>) for every claim."
        second_try = call_llm(stricter)
        if second_try and has_valid_citations(second_try, chunks):
            answer = second_try

    return {"answer": answer, "sources": list(dict.fromkeys([c["fir_number"] for c in chunks]))}


if __name__ == "__main__":
    ingest_records("records.json")
    result = answer_query("What thefts happened near a market street?")
    print(result["answer"])
    print("\nSources:", result["sources"])