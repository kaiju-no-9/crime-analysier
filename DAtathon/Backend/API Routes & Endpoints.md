---
tags:
  - api
  - backend
  - endpoints
  - routes
status: draft
created: 2026-07-09
updated: 2026-07-20
---

# 🔌 API Routes & Endpoints

Comprehensive API reference for the Crime Intelligence Platform. All endpoints are versioned under `/api/v1`.

---

## Response Format

> [!info] Standard Response Envelope
> All responses follow this structure:
> ```json
> {
>   "success": true,
>   "data": {},
>   "error": { "code": "string", "message": "string" },
>   "meta": { "page": 1, "total": 100, "audit_id": "uuid" }
> }
> ```
> Every response includes an `audit_id` for traceability.

---

## 🔐 Authentication

| Method | Endpoint        | Description          | Auth   | Request Body                      | Response                                                       |
| ------ | --------------- | -------------------- | ------ | --------------------------------- | -------------------------------------------------------------- |
| `POST` | `/auth/login`   | User login           | Public | `{ "email": "", "password": "" }` | `{ "token": "", "refresh_token": "", "user": {}, "role": "" }` |
| `POST` | `/auth/refresh` | Refresh JWT token    | Bearer | —                                 | `{ "token": "", "refresh_token": "" }`                         |
| `POST` | `/auth/logout`  | Invalidate session   | Bearer | —                                 | `{ "success": true }`                                          |
| `GET`  | `/auth/me`      | Current user profile | Bearer | —                                 | `{ "user": {}, "role": "", "jurisdiction": "" }`               |

---

## 💬 Conversational AI / Chat

| Method | Endpoint | Description | Auth | Request / Params | Response |
|---|---|---|---|---|---|
| `POST` | `/chat/query` | Submit NL query (text) | Bearer | `{ "message": "", "session_id": "", "language": "en" }` | `{ "answer": "", "citations": [], "source_type": "", "session_id": "" }` |
| `POST` | `/chat/voice` | Submit voice query | Bearer | `multipart/form-data: audio_file, language` | `{ "answer": "", "citations": [], "audio_response_url": "" }` |
| `GET` | `/chat/sessions` | List user's chat sessions | Bearer | query: `?page=&limit=` | `{ "sessions": [], "total": 0 }` |
| `GET` | `/chat/sessions/:id` | Get full session transcript | Bearer | — | `{ "messages": [], "metadata": {} }` |
| `GET` | `/chat/sessions/:id/export` | Export session as PDF | Bearer | — | `application/pdf` |
| `DELETE` | `/chat/sessions/:id` | Delete a chat session | Bearer | — | `{ "success": true }` |

### Chat Query Flow

```mermaid
sequenceDiagram
    participant User
    participant API as /chat/query
    participant NLP as Intent Classifier
    participant Router
    participant DB as PostgreSQL
    participant Neo as Neo4j
    participant Vec as Vector Store
    participant LLM as LLM + Citations
    User->>API: POST { message, language }
    API->>NLP: Classify intent & extract entities
    NLP->>Router: Route query
    alt Lookup Query
        Router->>DB: Text-to-SQL (CaseMaster)
    else Relationship Query
        Router->>Neo: Text-to-Cypher
    else Analytical Query
        Router->>Vec: RAG retrieval
    end
    Router->>LLM: Retrieved data + prompt template
    LLM->>API: Cited answer
    API->>User: { answer, citations[] }
```

---

## 📋 Case Management

| Method | Endpoint                    | Description                       | Auth   | Params / Body                                                 | Response                                                                           |
| ------ | --------------------------- | --------------------------------- | ------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `GET`  | `/cases`                    | List Cases (paginated, filterable) | Bearer | query: `?police_station_id=&case_status_id=&crime_major_head_id=&case_category_id=&gravity_offence_id=&from=&to=&page=&limit=` | `{ "data": [], "total": 0, "page": 1 }` |
| `GET`  | `/cases/:case_id`           | Get Case details                  | Bearer | —                                                             | `{ "case": {}, "accused": [], "victims": [], "complainants": [], "arrests": [], "acts_sections": [], "chargesheet": {}, "location": {}, "officer": {}, "station": {}, "diary_entries": [] }` |
| `GET`  | `/cases/:case_id/accused`   | Get Case accused details          | Bearer | —                                                             | `{ "accused": [] }`                                                                |
| `GET`  | `/cases/:case_id/victims`   | Get Case victim details           | Bearer | —                                                             | `{ "victims": [] }`                                                                |
| `GET`  | `/cases/:case_id/complainants`| Get Case complainant details    | Bearer | —                                                             | `{ "complainants": [] }`                                                           |
| `GET`  | `/cases/:case_id/arrests`   | Get Case arrest details           | Bearer | —                                                             | `{ "arrests": [] }`                                                                |
| `GET`  | `/cases/:case_id/acts-sections`| Get Case acts & sections      | Bearer | —                                                             | `{ "acts_sections": [] }`                                                          |
| `GET`  | `/cases/:case_id/chargesheet`| Get Case chargesheet details     | Bearer | —                                                             | `{ "chargesheet": {} }`                                                            |
| `GET`  | `/cases/:case_id/timeline`  | AI-generated case timeline        | Bearer | —                                                             | `{ "timeline_events": [], "sources": [] }`                                         |
| `GET`  | `/cases/:case_id/similar`   | Find similar past cases           | Bearer | query: `?top_k=5`                                             | `{ "similar_cases": [], "similarity_scores": [] }`                                 |
| `GET`  | `/cases/:case_id/network`   | Case network graph data           | Bearer | —                                                             | `{ "nodes": [], "edges": [] }`                                                     |

---

## 👤 Entities (Persons, Employees, Units)

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/accused/:id` | Accused details | Bearer |
| `GET` | `/victims/:id` | Victim details | Bearer |
| `GET` | `/complainants/:id` | Complainant details | Bearer |
| `GET` | `/employees/:id` | Employee details | Bearer |
| `GET` | `/units/:id` | Unit details | Bearer |
| `GET` | `/units/:id/cases` | Cases handled by this Unit | Bearer |
| `GET` | `/accused/:id/cases` | Cases involving this accused | Bearer |
| `GET` | `/accused/:id/network` | Accused's relationship network | Bearer |
| `GET` | `/accused/:id/transactions` | Financial transactions linked to accused | Bearer (Analyst+) |

---

## 📖 Lookups / Masters

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/lookups/crime-heads` | List crime major heads | Bearer |
| `GET` | `/lookups/case-categories` | List case categories | Bearer |
| `GET` | `/lookups/gravity-offences` | List gravity offences | Bearer |
| `GET` | `/lookups/case-statuses` | List case statuses | Bearer |
| `GET` | `/lookups/acts` | List acts | Bearer |
| `GET` | `/lookups/sections` | List sections | Bearer |
| `GET` | `/lookups/ranks` | List ranks | Bearer |
| `GET` | `/lookups/designations` | List designations | Bearer |

---

## 📊 Analytics & Insights

| Method | Endpoint | Description | Auth | Phase |
|---|---|---|---|---|
| `GET` | `/analytics/hotspots` | Crime hotspot data (KDE/DBSCAN) | Bearer | 1 |
| `GET` | `/analytics/trends` | Time-series crime trends | Bearer | 2 |
| `GET` | `/analytics/patterns` | Cross-case pattern clusters | Bearer (Analyst+) | 2 |
| `GET` | `/analytics/demographics` | Socio-demographic correlations | Bearer (Analyst+) | 2 |
| `GET` | `/analytics/forecast` | Crime forecasting | Bearer (Analyst+) | 3 |
| `POST` | `/analytics/custom` | Custom analytical query | Bearer (Analyst+) | 2 |

---

## 🕸️ Graph / Network

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/graph/query` | Run parameterized Cypher query | Bearer (Analyst+) |
| `GET` | `/graph/communities` | Detected communities (Louvain) | Bearer (Analyst+) |
| `GET` | `/graph/centrality?type=betweenness\|degree` | High-centrality nodes | Bearer (Analyst+) |
| `GET` | `/graph/shortest-path?from=&to=` | Shortest path between entities | Bearer (Analyst+) |

---

## 🛡️ Admin & Audit

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/admin/audit-log` | Query audit trail | Bearer (Supervisor+) |
| `GET` | `/admin/users` | List system users | Bearer (Supervisor+) |
| `PUT` | `/admin/users/:id/role` | Update user role | Bearer (Supervisor+) |
| `GET` | `/admin/system/health` | System health check | Bearer (Supervisor+) |

---

## Error Codes

| Code | Meaning |
|---|---|
| `400` | Bad request — malformed input |
| `401` | Unauthorized — invalid or expired token |
| `403` | Forbidden — role insufficient for this endpoint |
| `404` | Resource not found |
| `422` | Validation error — input doesn't match schema |
| `429` | Rate limited — too many requests |
| `500` | Internal server error |

---

## Related Notes

- [[Architecture Overview]] — How these APIs fit in the system
- [[Auth & Governance]] — RBAC matrix for endpoint access
- [[Data Model]] — Database schemas behind these endpoints
- [[Frontend Architecture]] — UI components consuming these APIs
- [[File & Folder Convention]] — Where route handlers live in the codebase
