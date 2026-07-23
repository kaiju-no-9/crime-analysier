---
tags:
  - tech-stack
  - infrastructure
  - tools
status: polished
created: 2026-07-09
updated: 2026-07-20
---

# 🛠️ Tech Stack

Full technology choices with rationale for each decision.

---

## Stack Overview

| Layer | Component | Tool | Why This Choice |
|---|---|---|---|
| **Frontend** | Core framework | React / Next.js | SSR for dashboards, rich ecosystem, TypeScript support |
| **Frontend** | Charts | Recharts / D3.js | Flexible, customizable data visualizations |
| **Frontend** | Network graphs | Cytoscape.js | Purpose-built for interactive "click node, see connections" UX |
| **Frontend** | Maps | Leaflet / Mapbox GL | Geospatial hotspot visualization with heatmap layers |
| **Backend** | API framework | Express.js (TypeScript) | TS unification, shared types with Next.js, robust routing and middleware ecosystem |
| **Backend** | Database ORM | Prisma | Type-safe queries (@prisma/client), postgres datasource, connection pooling (@prisma/adapter-pg) |
| **Backend** | ML Sidecar | Python ML Sidecar (FastAPI/Flask) | Isolated microservice (under packages/ml-models) for KDE/DBSCAN hotspots, Prophet forecasting, XGBoost/SHAP risk-flagging, RAG |
| **Backend** | Session / cache | Redis | Cheap follow-up-question context retention |
| **Backend** | Task queue | Celery + Redis | Background jobs (ETL, report generation, model inference) |
| **Database** | Primary store | PostgreSQL + PostGIS | Geospatial queries built in, battle-tested, ACID |
| **Database** | Graph store | Neo4j | Community detection, centrality, shortest-path natively |
| **Database** | Vector store | pgvector | Start simple (Postgres extension), migrate if >10M vectors |
| **AI/ML** | LLM | Self-hosted Llama/Mistral | Data sensitivity pushes toward on-prem inference |
| **AI/ML** | Embeddings | sentence-transformers | Multilingual embedding support |
| **AI/ML** | ML models | scikit-learn, XGBoost + SHAP, Prophet | SHAP makes risk flags explainable, not black-box |
| **Multilingual** | Translation | IndicTrans2 (AI4Bharat) | Kannada ↔ English, government-backed infrastructure |
| **Multilingual** | ASR / TTS | IndicConformer / IndicTTS | Kannada speech recognition and synthesis |
| **Auth** | Identity | Keycloak | Enterprise-grade identity provider, LDAP/AD integration |
| **DevOps** | Containerization | Docker | Consistent environments across dev/staging/prod |
| **DevOps** | Orchestration | Kubernetes | Production scaling and service management |
| **DevOps** | Hosting | State data center / NIC MeghRaj | Keeps FIR data within government-controlled environment |

---

## Architectural Decision Records

### 1. Why Express over FastAPI?

TypeScript unification allows for shared types between the Next.js frontend and the Express API gateway, increasing developer velocity and reducing interface bugs. Prisma offers a more modern, type-safe developer experience compared to traditional ORMs. Python is strictly isolated to an ML sidecar microservice where its ecosystem (scikit-learn, transformers, LangChain) truly shines, avoiding the complexity of a monolithic Python API backend.

### 2. Why pgvector first, not Milvus/Weaviate?

Adding the `pgvector` extension to the existing PostgreSQL instance avoids the operational overhead of running a separate vector database (embeddings source is CaseMaster.BriefFacts). This keeps the stack simpler for Phase 1. **Migrate to Milvus/Weaviate only if:**
- Vector count exceeds ~10M.
- Query latency exceeds acceptable thresholds.

Note: PostGIS is still useful for CaseMaster.latitude/longitude KDE queries even though coords are on the case table directly.

### 3. Why self-hosted LLM?

FIR and victim data are highly sensitive PII. Sending them to a third-party API requires a formal Data Processing Agreement (DPA) and may violate data residency requirements. Self-hosting (Llama 3 / Mistral 7B on a GPU node within the government network) eliminates these concerns.

### 4. Why Neo4j over recursive SQL?

Multi-hop relationship queries ("find all people connected to Person X within 3 degrees") are natural in Cypher (`MATCH (p)-[*1..3]-(target) ...`), whereas they are painful and slow as recursive CTEs in SQL. Neo4j also has built-in Louvain, PageRank, and centrality algorithms.

### 5. Why the real CCTNS schema over the simplified design-doc schema?

The real schema has jurisdiction hierarchy (Unit→District→State), legal classification (Act→Section→CrimeHead), arrest workflow, and chargesheet tracking. These are essential for RBAC scoping and accurate analytics.

---

## Related Notes

- [[Architecture Overview]] — How these tools fit together
- [[Frontend Architecture]] — Frontend-specific technology details
- [[AI & ML Pipeline]] — ML tools and model infrastructure
- [[File & Folder Convention]] — Codebase organization
- [[Data Model]] — Database schema details
