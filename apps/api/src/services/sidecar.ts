/**
 * Python ML Sidecar Client
 *
 * Typed HTTP client for the FastAPI ML sidecar running on ML_SIDECAR_URL
 * (default: http://localhost:8000). The Express API Gateway is the entry
 * point for all user requests; this module lets it delegate ML work
 * (RAG, Text-to-SQL/Cypher, Kannada translation, DBSCAN hotspots,
 * XGBoost risk flags, NER, and ETL triggers) to the Python sidecar
 * rather than duplicating or faking that logic in TypeScript.
 *
 * Every function returns a typed result or a { error: string } shape
 * on failure — callers must check for the error key.
 */

import { env } from "../../config/env.js";

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export interface SidecarChatResult {
  answer: string;
  citations: Array<{ fir_number: string; chunk: string; score: number }>;
  source_type: "rag" | "sql" | "cypher" | "none";
  error?: string;
}

export interface SidecarQueryResult {
  answer: string;
  sql?: string;
  cypher?: string;
  citations?: unknown[];
  detected_intent?: string;
  confidence?: number;
  error?: string;
}

export interface SidecarHotspotsResult {
  hotspots: Array<{
    cluster_id: number;
    size: number;
    center_lat: number;
    center_lng: number;
    crime_types: string[];
  }>;
  noise_count?: number;
  error?: string;
}

export interface SidecarTrendsResult {
  anomalies: Array<{
    day: string;
    count: number;
    expected: number;
    deviation: number;
  }>;
  summary?: string;
  error?: string;
}

export interface SidecarRiskFlagsResult {
  flagged: Array<{
    accused_name: string;
    reasons: string[];
    reviewed: boolean;
  }>;
  total?: number;
  error?: string;
}

export interface SidecarNERResult {
  PERSON: string[];
  LOCATION: string[];
  DATE: string[];
  CRIME_TYPE: string[];
  POLICE_STATION: string[];
  FIR_NUMBER: string[];
  ORGANIZATION: string[];
  WEAPON: string[];
  VEHICLE: string[];
  MONEY_AMOUNT: string[];
  error?: string;
}

export interface SidecarETLResult {
  status: "ok" | "error";
  neo4j?: { status: string; records_synced?: number };
  embeddings?: { records_processed: number; chunks_embedded: number };
  error?: string;
}

// ---------------------------------------------------------------------------
// Internal fetch helper
// ---------------------------------------------------------------------------

async function sidecarFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const baseUrl = (env.ML_SIDECAR_URL || "http://127.0.0.1:8000").replace("localhost", "127.0.0.1");
  const url = `${baseUrl}${path}`;
  const isPost = options.method === "POST" || options.method === "PUT";
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (isPost) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: AbortSignal.timeout(60000),
    });
    const json = await res.json() as T;
    if (!res.ok) {
      const detail = (json as { detail?: string }).detail ?? `HTTP ${res.status}`;
      return { error: `Sidecar error: ${detail}` } as T;
    }
    return json;
  } catch (err) {
    console.error(`[Sidecar] Failed to reach ${url}:`, err);
    return { error: "ML sidecar is unavailable. Please ensure the Python service is running." } as T;
  }
}

// ---------------------------------------------------------------------------
// Chat / NLP endpoints
// ---------------------------------------------------------------------------

/**
 * RAG chatbot — semantic retrieval + cited LLM answer.
 * Maps to POST /chat/query on the Python sidecar.
 */
export async function sidecarChatQuery(query: string): Promise<SidecarChatResult> {
  return sidecarFetch<SidecarChatResult>("/chat/query", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

/**
 * Auto-router — classifies intent (lookup/relationship/analytical)
 * then dispatches to SQL, Cypher, or RAG automatically.
 * Maps to POST /query/auto on the Python sidecar.
 */
export async function sidecarAutoQuery(query: string): Promise<SidecarQueryResult> {
  return sidecarFetch<SidecarQueryResult>("/query/auto", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

/**
 * Text-to-SQL — translates NL to SQL and executes against fir_records.
 * Maps to POST /query/sql on the Python sidecar.
 */
export async function sidecarSQLQuery(query: string): Promise<SidecarQueryResult> {
  return sidecarFetch<SidecarQueryResult>("/query/sql", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

/**
 * Text-to-Cypher — translates NL to Cypher and executes against Neo4j.
 * Maps to POST /query/cypher on the Python sidecar.
 */
export async function sidecarCypherQuery(query: string): Promise<SidecarQueryResult> {
  return sidecarFetch<SidecarQueryResult>("/query/cypher", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

/**
 * Kannada text translation + routing.
 * Maps to POST /query/kannada on the Python sidecar.
 * @param backend - which backend to route the translated query to: "sql" | "cypher" | "rag"
 */
export async function sidecarKannadaQuery(
  query: string,
  backend: "sql" | "cypher" | "rag" = "sql",
): Promise<SidecarQueryResult> {
  return sidecarFetch<SidecarQueryResult>("/query/kannada", {
    method: "POST",
    body: JSON.stringify({ query, backend }),
  });
}

// ---------------------------------------------------------------------------
// Analytics endpoints
// ---------------------------------------------------------------------------

/**
 * DBSCAN hotspot clusters from the Python ML model.
 * Maps to GET /analytics/hotspots on the Python sidecar.
 * Note: the Python sidecar uses DBSCAN (eps=0.005); the Express controller
 * also runs a SQL grid-based clustering. Both are returned to the frontend.
 */
export async function sidecarHotspots(): Promise<SidecarHotspotsResult> {
  const res = await sidecarFetch<any>("/analytics/hotspots");
  if (res?.error) return { hotspots: [], error: res.error };
  const clusters = Array.isArray(res) ? res : res?.clusters ?? res?.hotspots ?? [];
  return { hotspots: clusters, noise_count: res?.n_noise_points ?? res?.noise_count ?? 0 };
}

/**
 * Seasonal decomposition trend + anomaly flags.
 * Maps to GET /analytics/trends on the Python sidecar.
 */
export async function sidecarTrends(): Promise<SidecarTrendsResult> {
  return sidecarFetch<SidecarTrendsResult>("/analytics/trends");
}

/**
 * XGBoost + SHAP risk flags for repeat-offender detection.
 * Maps to GET /analytics/risk-flags on the Python sidecar.
 * @param role - forwarded X-User-Role header value
 */
export async function sidecarRiskFlags(role: string): Promise<SidecarRiskFlagsResult> {
  return sidecarFetch<SidecarRiskFlagsResult>("/analytics/risk-flags", {
    headers: { "X-User-Role": role },
  });
}

/**
 * Mark a risk flag as reviewed.
 * Maps to POST /analytics/risk-flags/review on the Python sidecar.
 */
export async function sidecarReviewRiskFlag(payload: {
  accused_name: string;
  reviewer: string;
  decision: string;
  role: string;
}): Promise<{ status: string; accused_name: string; error?: string }> {
  return sidecarFetch("/analytics/risk-flags/review", {
    method: "POST",
    body: JSON.stringify({
      accused_name: payload.accused_name,
      reviewer: payload.reviewer,
      decision: payload.decision,
    }),
    headers: { "X-User-Role": payload.role },
  });
}

// ---------------------------------------------------------------------------
// NER endpoint
// ---------------------------------------------------------------------------

/**
 * Named Entity Recognition — extracts 10 entity types from case text.
 * Maps to POST /extract/entities on the Python sidecar.
 */
export async function sidecarExtractEntities(text: string): Promise<SidecarNERResult> {
  return sidecarFetch<SidecarNERResult>("/extract/entities", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

// ---------------------------------------------------------------------------
// ETL trigger
// ---------------------------------------------------------------------------

/**
 * Trigger Neo4j graph rebuild + document re-embedding.
 * Maps to POST /etl/run on the Python sidecar.
 * Requires reviewer role on the sidecar side.
 */
export async function sidecarRunETL(role: string): Promise<SidecarETLResult> {
  return sidecarFetch<SidecarETLResult>("/etl/run", {
    method: "POST",
    headers: { "X-User-Role": role },
  });
}
