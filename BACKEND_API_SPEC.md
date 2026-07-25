# 🔌 Crime Intelligence Platform — Backend API Specification

This document provides a comprehensive REST API and backend specification for the **Crime Intelligence Platform (Crime Analyser)**. This specification contains **only** the active, currently implemented endpoints, parameters, and response structures in the backend services. Use this document as the ground truth to build or generate frontend interfaces.

---

## 🏗️ System Overview

The platform uses a double-backend architecture:
1. **API Gateway (Express + TypeScript)**: Runs on `http://localhost:3000`. It manages database transactions, user session history, audits, and Keycloak role-based authorization (RBAC). It mounts routes under `/api/v1`.
2. **AI/ML Sidecar (FastAPI + Python)**: Runs on `http://localhost:8000`. It processes deep analytical work (RAG, DBSCAN hotspot maps, XGBoost repeat-offender flagging, Named Entity Extraction, and cypher/SQL translators). The API Gateway proxies these requests to the sidecar automatically.

### Codebase Entrypoints & Routes
- API Setup: [app.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/app.ts)
- Route Registrar: [routes/index.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/index.ts)
- Python Sidecar Entry: [main.py](file:///Users/nishchaykumar/Desktop/crime-analysier/packages/ml-models/api/main.py)

---

## 🔑 Authentication & Local Bypass

### Production Authentication
Authentication is token-based using Keycloak. Requests to protected routes must provide a Bearer JWT token in the headers:
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

### Local Dev Bypass Mode (`DEV_AUTH_BYPASS=true`)
In the local development environment, Keycloak token verification is bypassed by setting `DEV_AUTH_BYPASS=true` in the `.env` file. 
- In bypass mode, the backend automatically attaches a synthetic **Admin** user with the following profile:
  ```json
  {
    "userId": "dev-bypass-user",
    "email": "dev@crime-analyser.local",
    "role": "admin"
  }
  ```
- No headers or authorization calls are strictly validated. You can send any placeholder header (e.g., `Authorization: Bearer dev-token`).

### User Roles & Permissions Matrix
The platform supports four roles, checked via middleware:
1. `officer`: Standard view-only and case registry permissions.
2. `analyst`: Access to advanced analytics (risk flags, community graphs, demographic trends, custom SQL execution).
3. `supervisor`: Supervisor management controls, database audits, and ETL triggers.
4. `admin`: System-level configurations and role modifications.

---

## 📦 Standard Response Envelopes

All Express Gateway `/api/v1` routes return a structured JSON response envelope. 

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "audit_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "page": 1,       // Optional: present on paginated lists
    "total": 100     // Optional: present on paginated lists
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE_STRING",
    "message": "Human-readable description of what went wrong"
  },
  "meta": {
    "audit_id": "8c2deb4d-3b7d-4bad-9bdd-2b0d7b3dc7cc"
  }
}
```

### HTTP Status Codes
- `200 OK`: Request succeeded.
- `201 Created`: Resource created.
- `400 Bad Request`: Input syntax error, missing required fields, or validation failures.
- `401 Unauthorized`: Token missing, invalid, or expired.
- `403 Forbidden`: User role lacks permission for the endpoint.
- `404 Not Found`: Requested case, session, or record doesn't exist.
- `501 Not Implemented`: Endpoint exists but functionality is stubbed (e.g., PDF export).
- `503 Service Unavailable`: Express API could not reach the Python ML sidecar.

---

## 🗂️ Express API Gateway Endpoints (`http://localhost:3000/api/v1`)

### 🔐 1. Authentication Router
Route implementation: [auth.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/auth.ts)

#### `POST /auth/login`
Authenticates a user via Keycloak.
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "user_password"
  }
  ```
- **Response `data`**:
  ```json
  {
    "token": "eyJhbGciOi...",
    "refresh_token": "eyJhbGciOi...",
    "user": {
      "id": "keycloak-uuid",
      "name": "Jane Doe",
      "email": "user@example.com",
      "roles": ["officer"]
    },
    "expires_in": 3600
  }
  ```

#### `POST /auth/refresh`
Refreshes the expired access token.
- **Request Body**:
  ```json
  {
    "refresh_token": "eyJhbGciOi..."
  }
  ```
- **Response `data`**:
  ```json
  {
    "token": "new-access-token",
    "refresh_token": "new-refresh-token",
    "expires_in": 3600
  }
  ```

#### `POST /auth/logout`
Logs the user out and revokes tokens.
- **Request Body**:
  ```json
  {
    "refresh_token": "eyJhbGciOi..."
  }
  ```
- **Response `data`**:
  ```json
  {
    "success": true
  }
  ```

#### `GET /auth/me`
Retrieves current profile details, linking Keycloak profiles with database Employee and Jurisdiction structures.
- **Response `data`**:
  ```json
  {
    "user": {
      "id": "keycloak-uuid",
      "name": "Jane Doe",
      "email": "officer123@ksp.gov.in",
      "roles": ["officer"]
    },
    "employee": {
      "id": 45,
      "name": "Jane",
      "kgid": "officer123@ksp.gov.in",
      "rank": "Sub-Inspector",
      "designation": "Station Writer",
      "unit": "Koramangala Police Station",
      "district": "Bengaluru City"
    },
    "jurisdiction": {
      "unit": "Koramangala Police Station",
      "unit_type": "Police Station",
      "district": "Bengaluru City"
    }
  }
  ```

---

### 📋 2. Case Management Router
Route implementation: [cases.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/cases.ts)

#### `GET /cases`
Lists case records. Paginated and filterable.
- **Query Parameters**:
  - `page`: Page index (default: `1`, number)
  - `limit`: Records per page (default: `20`, number)
  - `police_station_id`: Filter by unit ID (number)
  - `case_status_id`: Filter by status ID (number)
  - `crime_major_head_id`: Filter by crime group ID (number)
  - `case_category_id`: Filter by category ID (number)
  - `gravity_offence_id`: Filter by gravity score ID (number)
  - `from`: Start registered date (ISO Date String, e.g., `2026-01-01T00:00:00Z`)
  - `to`: End registered date (ISO Date String)
- **Response `data`**: Array of case objects containing relational models (`caseCategory`, `gravityOffence`, `crimeMajorHead`, `caseStatus`, `registeredAtUnit`).

#### `GET /cases/:case_id`
Retrieves detailed, multi-table records for a single case.
- **Response `data`**:
  - Case Master fields (Crime No, Incident times, coordinates, narrative).
  - Linked arrays: `victims`, `accused`, `complainants`, `arrestSurrenders` (with officer and court embeds), `actSectionAssociations` (act/section details), `chargesheetDetails` (filing officer), and `registeredAtUnit`.

#### `GET /cases/:case_id/accused`
Lists the accused individuals linked to the case.
- **Response `data`**:
  ```json
  {
    "accused": [
      {
        "accusedMasterId": 234,
        "accusedName": "Ram Singh",
        "ageYear": 34,
        "arrestSurrenders": [ ... ]
      }
    ]
  }
  ```

#### `GET /cases/:case_id/victims`
- **Response `data`**: `{ "victims": [...] }`

#### `GET /cases/:case_id/complainants`
- **Response `data`**: `{ "complainants": [...] }` *(complainant data enriched with occupation, religion, and caste details)*

#### `GET /cases/:case_id/arrests`
Retrieves arrest and surrender actions executed under the case.
- **Response `data`**: `{ "arrests": [...] }` *(includes accused name, arresting/investigating officer name, rank, court, state, and district)*

#### `GET /cases/:case_id/acts-sections`
- **Response `data`**: `{ "acts_sections": [...] }` *(returns associated Acts and specific IPC/Special Laws sections)*

#### `GET /cases/:case_id/chargesheet`
- **Response `data`**: `{ "chargesheet": { ... } }` *(returns chargesheet type, filing date, and filing employee details)*

#### `GET /cases/:case_id/timeline`
Generates a sorted, chronological timeline of key event occurrences during the case life.
- **Response `data`**:
  ```json
  {
    "timeline_events": [
      {
        "date": "2026-03-01T15:30:00.000Z",
        "type": "INCIDENT_START",
        "description": "Incident occurred (start)",
        "details": { "from": "2026-03-01T15:30:00.000Z", "to": "2026-03-01T17:00:00.000Z" }
      },
      {
        "date": "2026-03-02T10:00:00.000Z",
        "type": "CASE_REGISTERED",
        "description": "FIR registered — Crime No: 0045/2026",
        "details": { "crimeNo": "0045/2026", "caseNo": "CASE-4522" }
      },
      {
        "date": "2026-03-05T09:15:00.000Z",
        "type": "ARREST",
        "description": "Arrest of Ram Singh by Officer Kumar",
        "details": { "accused": "Ram Singh", "officer": "Kumar" }
      }
    ],
    "sources": [
      { "act": "IPC 1860", "section": "379" }
    ]
  }
  ```

#### `GET /cases/:case_id/similar`
Performs a cosine similarity search on the backend's vector store (using `all-MiniLM-L6-v2` embeddings of the brief facts).
- **Query Parameters**:
  - `top_k`: Number of matches (default: `5`)
- **Response `data`**:
  ```json
  {
    "similar_cases": [
      {
        "case_master_id": 98,
        "crime_no": "0012/2025",
        "text_chunk": "The accused broke into the warehouse at midnight..."
      }
    ],
    "similarity_scores": [0.8943]
  }
  ```

#### `GET /cases/:case_id/network`
Generates node and edge graph details for plotting case-centric relation diagrams in the UI.
- **Response `data`**:
  ```json
  {
    "nodes": [
      { "id": "case_45", "label": "0045/2026", "type": "Case" },
      { "id": "accused_234", "label": "Ram Singh", "type": "Accused" },
      { "id": "officer_12", "label": "Kumar", "type": "Employee" }
    ],
    "edges": [
      { "from": "accused_234", "to": "case_45", "relationship": "ACCUSED_IN", "properties": { "personId": "P-988" } },
      { "from": "case_45", "to": "officer_12", "relationship": "REGISTERED_BY" }
    ]
  }
  ```

---

### 👤 3. Entities Router
Route implementation: [entities.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/entities.ts)

#### `GET /accused/:id`
Retrieves detailed file of an accused, including case links and arrest history.

#### `GET /accused/:id/cases`
Lists all cases involving this accused, resolving direct case associations and arrested junction linkages.
- **Response `data`**: `{ "cases": [...] }`

#### `GET /accused/:id/network`
Generates relationship network coordinates (nodes/edges) for a specific accused. Connects co-accused, common cases, and arresting officers.
- **Response `data`**: `{ "nodes": [...], "edges": [...] }`

#### `GET /accused/:id/transactions`
- **Permissions**: `analyst` role required.
- **Response `data`**: `{ "transactions": [], "total": 0 }` *(Note: Returns placeholder structure awaiting external finance integrations).*

#### `GET /victims/:id`
Retrieves details of a victim and links their case.

#### `GET /complainants/:id`
Retrieves complainant profiles, including Occupation, Religion, and Caste identifiers.

#### `GET /employees/:id`
Retrieves a detailed employee profile (rank, designation, unit station), along with lists of cases registered by them and arrests made.

#### `GET /units/:id`
Retrieves unit metadata (district, state, unit classification) and lists all officers posted there.

#### `GET /units/:id/cases`
Lists paginated cases handled by a specific police unit.
- **Query Parameters**: `page` (number), `limit` (number).
- **Response `data`**: Array of cases, with pagination headers in `meta`.

---

### 💬 4. Conversational AI / Chat Router
Route implementation: [chat.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/chat.ts)

#### `POST /chat/query`
Sends a natural language query to the RAG backend. The Express API handles history logging and audit logs, and delegates the semantic query processing to the Python ML sidecar.
- **Request Body**:
  ```json
  {
    "message": "Find NDPS cases involving drug seizures in Indiranagar",
    "session_id": "optional-session-uuid",
    "language": "en"
  }
  ```
- **Response `data`**:
  ```json
  {
    "answer": "There are 2 matching NDPS cases in the database: ...",
    "citations": [
      {
        "fir_number": "0023/2026",
        "chunk": "Seized 2.5kg MDMA from accused's motorcycle in Indiranagar...",
        "score": 0.824
      }
    ],
    "source_type": "rag", // can be "rag" | "sql" | "cypher" | "none"
    "session_id": "session-uuid",
    "language": "en"
  }
  ```

#### `POST /chat/voice`
Voice query submission.
- **Response `data`**: `{ "answer": "Voice processing not yet implemented. Please use text queries.", "citations": [], "audio_response_url": "" }` *(Stubbed fallback).*

#### `GET /chat/sessions`
Lists chat sessions belonging to the authenticated user (sorted by most recently updated).
- **Query Parameters**: `page` (number), `limit` (number).
- **Response `data`**: `{ "sessions": [...], "total": 12, "page": 1 }` *(Each session contains a nested `_count.messages` integer).*

#### `GET /chat/sessions/:id`
Retrieves the complete message history (user and assistant exchanges) and session metadata.
- **Response `data`**:
  ```json
  {
    "messages": [
      { "chatMessageId": 120, "role": "user", "content": "Hello", "createdAt": "2026-07-25..." },
      { "chatMessageId": 121, "role": "assistant", "content": "Hi, how can I assist...", "sourceType": "none", "citations": null }
    ],
    "metadata": {
      "session_id": "session-uuid",
      "language": "en",
      "title": "Initial Query Title",
      "created_at": "2026-07-25...",
      "updated_at": "2026-07-25..."
    }
  }
  ```

#### `GET /chat/sessions/:id/export`
- **Response**: `501 NOT_IMPLEMENTED` *(Stubbed fallback; returns error code block).*

#### `DELETE /chat/sessions/:id`
Deletes a chat session and all associated messages.
- **Response `data`**: `{ "success": true }`

---

### 📊 5. Analytics & Insights Router
Route implementation: [analytics.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/analytics.ts)

#### `GET /analytics/hotspots`
Combines a relational SQL grid-based clustering with DBSCAN clusters returned by the Python ML sidecar. Used for plotting geospatial heatmap clusters.
- **Query Parameters**:
  - `district_id`: Filter by district ID (number, optional)
  - `crime_major_head_id`: Filter by major head ID (number, optional)
  - `from` & `to`: Date filtering (ISO Date Strings, optional)
- **Response `data`**:
  ```json
  {
    "sql_grid_hotspots": [
      {
        "lat_bin": 12.97,
        "lng_bin": 77.59,
        "case_count": 14,
        "center_lat": 12.9712,
        "center_lng": 77.5904
      }
    ],
    "ml_dbscan_hotspots": [
      {
        "cluster_id": 0,
        "size": 5,
        "center_lat": 12.9691,
        "center_lng": 77.5891,
        "crime_types": ["THEFT"]
      }
    ],
    "ml_noise_count": 2,
    "ml_error": null
  }
  ```

#### `GET /analytics/trends`
Combines monthly trend numbers grouped by crime major head with seasonal decomposition anomaly indicators from the Python sidecar.
- **Query Parameters**:
  - `district_id`: Filter by district ID (number, optional)
  - `granularity`: `"day" | "week" | "month" | "year"` (default: `"month"`)
  - `from` & `to`: Date filtering (ISO Date Strings, optional)
- **Response `data`**:
  ```json
  {
    "sql_trends": [
      { "period": "2026-03", "crime_head": "THEFT", "count": 12 },
      { "period": "2026-03", "crime_head": "NDPS", "count": 4 }
    ],
    "ml_anomalies": [
      {
        "day": "2026-03-15",
        "count": 12,
        "expected": 3,
        "deviation": 9
      }
    ],
    "ml_summary": "Overall counts reflect standard ranges, with a spike in theft detected on 2026-03-15.",
    "ml_error": null
  }
  ```

#### `GET /analytics/patterns`
- **Permissions**: `analyst` role required.
- **Query Parameters**:
  - `district_id`: Filter by district ID (number, optional)
  - `min_cluster_size`: Minimum matching cases (default: `3`)
- **Response `data`**: Lists patterns of repeated crimes sharing similar categories, locations, and timeframe constraints.

#### `GET /analytics/demographics`
- **Permissions**: `analyst` role required.
- **Query Parameters**:
  - `district_id` (number, optional)
  - `from` & `to` (ISO Dates, optional)
- **Response `data`**:
  ```json
  {
    "demographics": {
      "total_complainants": 45,
      "by_occupation": { "Agriculture": 12, "Self-employed": 20, "Student": 13 },
      "by_religion": { "Hindu": 32, "Muslim": 10, "Christian": 3 },
      "by_caste": { "General": 25, "OBC": 20 }
    }
  }
  ```

#### `GET /analytics/forecast`
Generates a forward projection of cases based on historical averages and growth coefficients.
- **Permissions**: `analyst` role required.
- **Query Parameters**:
  - `district_id` (number, optional)
  - `horizon_months`: Months forward to project (default: `6`)
- **Response `data`**:
  ```json
  {
    "forecast": [
      { "month_offset": 1, "projected_cases": 15, "confidence": "low" }
    ],
    "basis": { "avg_monthly": 14.2, "growth_rate": 0.02, "historical_months": 12 }
  }
  ```

#### `POST /analytics/custom`
Executes raw SQL query inputs. Safe execution is guarded by validation regex layers and strict parameter bindings.
- **Permissions**: `analyst` role required.
- **Request Body**:
  ```json
  {
    "query": "SELECT COUNT(*)::int AS count FROM \"CaseMaster\" WHERE \"PoliceStationID\" = $1",
    "parameters": { "0": 4 }
  }
  ```
- **Response `data`**:
  ```json
  {
    "result": [
      { "count": 28 }
    ]
  }
  ```

#### `GET /analytics/risk-flags`
Fetches XGBoost risk-flagged repeat offenders along with human-reviewable explanations.
- **Permissions**: `analyst` role required.
- **Response `data`**:
  ```json
  {
    "flagged": [
      {
        "accused_name": "Ramesh Gowda",
        "reasons": [
          "Accused in 4 previous theft cases",
          "Arrested twice in Koramangala and HSR Layout within 90 days"
        ],
        "reviewed": false
      }
    ],
    "total": 1
  }
  ```

#### `POST /analytics/risk-flags/review`
Logs an analyst's or supervisor's review decision for a flagged suspect.
- **Permissions**: `analyst` role required.
- **Request Body**:
  ```json
  {
    "accused_name": "Ramesh Gowda",
    "reviewer": "Officer Anil Kumar",
    "decision": "approved" // or "dismissed"
  }
  ```
- **Response `data`**:
  ```json
  {
    "status": "logged",
    "accused_name": "Ramesh Gowda"
  }
  ```

---

### 🕸️ 6. Graph / Network Router
Route implementation: [graph.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/graph.ts)

#### `POST /graph/query`
Sends a Cypher graph query. Fallback logic resolves relationships in PostgreSQL if Neo4j is offline.
- **Permissions**: `analyst` role required.
- **Request Body**:
  ```json
  {
    "query": "MATCH (a:Accused)-[r:ACCUSED_IN]->(c:Case) RETURN a, r, c LIMIT 10",
    "parameters": {}
  }
  ```
- **Response `data`**: Nodes and edges structures (similar to `/cases/:id/network`).

#### `GET /graph/communities`
Returns community node groups detected using union-find on co-accused pairs sharing cases.
- **Permissions**: `analyst` role required.
- **Response `data`**:
  ```json
  {
    "communities": [
      {
        "id": 1,
        "members": [
          { "id": 234, "name": "Ram Singh" },
          { "id": 237, "name": "Shyam Singh" }
        ],
        "size": 2
      }
    ]
  }
  ```

#### `GET /graph/centrality`
Lists centrality nodes indicating highly connected network figures.
- **Permissions**: `analyst` role required.
- **Query Parameters**:
  - `type`: `"degree" | "betweenness"` (default: `"degree"`)
  - `limit`: (number, default: `20`)
- **Response `data`**:
  ```json
  {
    "nodes": [
      { "id": 234, "name": "Ram Singh", "centrality": 5, "type": "Accused" }
    ],
    "centrality_type": "degree"
  }
  ```

#### `GET /graph/shortest-path`
Calculates connections between two accused individuals via BFS.
- **Permissions**: `analyst` role required.
- **Query Parameters**:
  - `from`: Accused Master ID (number)
  - `to`: Accused Master ID (number)
- **Response `data`**:
  ```json
  {
    "path": [
      { "id": 234, "name": "Ram Singh", "type": "Accused" },
      { "id": 45, "name": "0045/2026", "type": "Case" },
      { "id": 237, "name": "Shyam Singh", "type": "Accused" }
    ],
    "distance": 2,
    "relationship": "CO_ACCUSED_IN_SAME_CASE"
  }
  ```

---

### 🔄 7. ETL Sync Router
Route implementation: [etl.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/etl.ts)

#### `POST /etl/run`
Triggers the Neo4j knowledge graph rebuild and RAG document re-embedding on the Python ML sidecar.
- **Permissions**: `supervisor` role required.
- **Response `data`**:
  ```json
  {
    "status": "ok",
    "neo4j": {
      "status": "success",
      "records_synced": 412
    },
    "embeddings": {
      "records_processed": 120,
      "chunks_embedded": 450
    }
  }
  ```

---

### 🛡️ 8. Admin & Audit Router
Route implementation: [admin.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/admin.ts)

#### `GET /admin/audit-log`
Queries systemic operations and user actions.
- **Permissions**: `supervisor` role required.
- **Query Parameters**: `page` (number), `limit` (number), `user_id` (string), `action` (string), `from` (ISO Date), `to` (ISO Date).
- **Response `data`**: `{ "entries": [...], "total": 23, "page": 1 }`

#### `GET /admin/users`
Lists Keycloak realm users, falling back to database Employee records if Keycloak is offline.
- **Permissions**: `supervisor` role required.
- **Query Parameters**: `page` (number), `limit` (number).
- **Response `data`**: `{ "users": [...], "total": 15, "page": 1 }`

#### `PUT /admin/users/:id/role`
Updates a user's role and logs the audit event.
- **Permissions**: `supervisor` role required.
- **Request Body**:
  ```json
  {
    "role": "analyst" // officer | analyst | supervisor | admin
  }
  ```
- **Response `data`**: `{ "success": true, "user_id": "keycloak-uuid", "role": "analyst" }`

#### `GET /admin/system/health`
Performs health diagnostics across database services and prints records counts.
- **Permissions**: `supervisor` role required.
- **Response `data`**:
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-07-25T08:30:00.000Z",
    "services": {
      "database": { "status": "ok", "latency_ms": 12 },
      "cases": { "status": "ok", "latency_ms": 0, "details": { "total": 412 } },
      "employees": { "status": "ok", "latency_ms": 0, "details": { "total": 60 } },
      "chat_sessions": { "status": "ok", "latency_ms": 0, "details": { "total": 12 } },
      "audit_log": { "status": "ok", "latency_ms": 0, "details": { "total": 140 } }
    }
  }
  ```

---

### 📖 9. Lookups / Masters Router
Route implementation: [lookups.ts](file:///Users/nishchaykumar/Desktop/crime-analysier/apps/api/src/routes/lookups.ts)

All lookup endpoints require `Authorization` header verification, but are accessible to all roles (minimum: `officer`). They are used to populate dropdown filters.

| Method | Endpoint | Query Parameters | Description / Inner Entities |
|---|---|---|---|
| `GET` | `/lookups/crime-heads` | None | Returns hierarchical crime major heads along with child `crimeSubHeads`. |
| `GET` | `/lookups/crime-sub-heads` | `?crime_head_id=2` | Returns subheads belonging to a major head. |
| `GET` | `/lookups/case-categories` | None | Lists case category groups. |
| `GET` | `/lookups/gravity-offences` | None | Lists seriousness scores. |
| `GET` | `/lookups/case-statuses` | None | Returns active police/court statuses. |
| `GET` | `/lookups/acts` | None | Lists Acts (e.g., IPC) and child section count indicators. |
| `GET` | `/lookups/sections` | `?act_code=IPC` | Lists sections belonging to a specific Act code. |
| `GET` | `/lookups/ranks` | None | Returns department ranks ordered by hierarchical seniority. |
| `GET` | `/lookups/designations` | None | Returns employee structural designations. |
| `GET` | `/lookups/districts` | None | Returns active administrative police districts. |
| `GET` | `/lookups/states` | None | Lists states. |
| `GET` | `/lookups/unit-types` | None | Lists unit types (e.g., Circle Office, Police Station). |

---

## 🐍 Python FastAPI Sidecar Endpoints (`http://localhost:8000`)

While the Express gateway wraps the majority of routes, the FastAPI ML sidecar exposes direct APIs that are permitted for frontend consumption if required (particularly for direct ML exploration or fallback).

#### `POST /extract/entities`
Extracts 10 entity categories from raw police document strings (Named Entity Recognition).
- **Request Body**:
  ```json
  {
    "text": "Complainant Gowda reported a theft of a black Bajaj Pulsar on 2026-03-01 by a suspect named Ramesh using a iron rod near Indiranagar Metro Station."
  }
  ```
- **Response Body**:
  ```json
  {
    "entities": {
      "PERSON": ["Gowda", "Ramesh"],
      "LOCATION": ["Indiranagar Metro Station"],
      "DATE": ["2026-03-01"],
      "CRIME_TYPE": ["theft"],
      "POLICE_STATION": [],
      "FIR_NUMBER": [],
      "ORGANIZATION": [],
      "WEAPON": ["iron rod"],
      "VEHICLE": ["Bajaj Pulsar"],
      "MONEY_AMOUNT": []
    }
  }
  ```

#### `POST /query/kannada`
Translates Kannada text and dispatches it directly to SQL, Cypher, or RAG engines.
- **Request Body**:
  ```json
  {
    "query": "ಇಂದಿರಾನಗರದಲ್ಲಿ ಕಳ್ಳತನ ಪ್ರಕರಣಗಳು", // Kannada text query
    "backend": "sql" // or "cypher" | "rag"
  }
  ```
- **Response Body**: `{ "answer": "Translated response content...", "citations": [...] }`

#### `POST /query/auto`
Translates the query intent automatically, forwarding it to the optimal query engine.
- **Request Body**: `{ "query": "Show me relationships between suspects" }`
- **Response Body**: Contains intent classification fields (`detected_intent`, `confidence`) and the result answer.
