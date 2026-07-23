---
tags:
  - architecture
  - system-design
  - core
status: polished
created: 2026-07-09
updated: 2026-07-20
---

# 📐 Architecture Overview

## Design Philosophy

- **Governance-first:** Authentication, citation, and audit at every layer — never bolted on as an afterthought.
- **Layered separation:** Data Sources → Knowledge → Reasoning → Interface. Each layer has clear, bounded responsibilities.
- **Privacy by design:** PII stays within government-controlled infrastructure; LLM inference on-prem or under a formal Data Processing Agreement (DPA).
- **Incremental delivery:** Prove the RAG + multilingual pipeline first (Phase 1), add predictive capabilities only after validation and governance hardening (Phase 2 & 3).

---

## Reference Architecture

Four layers, bottom-up: data sources feed a knowledge layer, which feeds reasoning/analytics, which feeds the interface layer investigators actually use.

```mermaid
graph BT
    subgraph Data Sources
        A1[CaseMaster / CCTNS (FIR, UDR, PAR, Zero FIR)]
        A2[Biometrics: NAFIS]
        A3[Financial transactions]
        A4[Socio-economic and census data]
    end
    subgraph Knowledge Layer
        B1[Vector store - RAG]
        B2[Knowledge graph]
    end
    subgraph Reasoning and Analytics
        C1[Express API Gateway]
        C2[Python ML Sidecar]
        C3[Graph analytics]
    end
    subgraph Interface Layer
        D1[Next.js Web App - Chat, Dashboards, Network Viewer]
    end
    
    A1 --> B1
    A2 --> B1
    A3 --> B1
    A4 --> B1
    A1 --> B2
    A2 --> B2
    A3 --> B2
    A4 --> B2
    B1 --> C2
    B2 --> C2
    B1 --> C3
    B2 --> C3
    C2 --> C1
    C3 --> C1
    C1 --> D1
```

---

## Layer Responsibilities

| Layer | Responsibility | Key Components |
|---|---|---|
| **Interface Layer** | User-facing interaction surfaces | Next.js Web App (Chat UI, Dashboards, Network Viewer) |
| **Reasoning & Analytics** | Orchestration, API logic, ML analytics, graph processing | Express API Gateway, Python ML Sidecar, Graph analytics |
| **Knowledge Layer** | Structuring unstructured and relational data | PostgreSQL (Prisma), Vector Store (pgvector), Knowledge Graph (Neo4j) |
| **Data Sources** | Ingesting external systems of record | CCTNS (FIRs), NAFIS (Biometrics), Financial/Census |

---

## Request Lifecycle

```mermaid
graph LR
    User["User"] <-->|Interact| UI["Next.js Web App"]
    UI <-->|API Calls| Gateway["Express API Gateway<br>(Auth, Routing, CRUD, Audit logs)"]
    Gateway <-->|ML Tasks| ML["Python ML Sidecar<br>(RAG, Hotspots, Forecasting, Explainability)"]
```

### Detailed Flow

1. **User query** — Typed or spoken, English or Kannada. Next.js Web App passes this to the Express API Gateway.
2. **Understand & Audit** — Express authenticates the user, logs the request, and forwards the query for intent classification to the Python ML Sidecar.
3. **Route & retrieve** — The Express API router branches based on sidecar extraction:
   - *Lookup queries* ("status of case 104430006202600001") → Express queries PostgreSQL using Prisma.
   - *Relationship queries* ("who else is linked to this accused") → Translate to Cypher and query Neo4j.
   - *Open/analytical queries* ("similar cases," "burglaries pattern") → Express routes query to Python ML Sidecar for embeddings search / RAG.
4. **Synthesize** — The ML Sidecar uses the LLM to compose the response. Every factual claim is tagged with the record ID it came from.
5. **Deliver & log** — Express returns the translated response to the Next.js Web App, generates voice (TTS) if it was a voice query, and writes a final immutable audit log entry.

> [!note] 18-digit CrimeNo encoding scheme
> The primary identifier across the system is the 18-digit CrimeNo (e.g. 104430006202600001), which encodes the category prefix, state, district, unit, year, and serial number.

---

## Cross-cutting Concerns

> [!warning] Governance is NOT a fifth box
> Every query is authenticated and role-scoped by the Express API Gateway. Every chatbot answer cites the record it drew from. Every access is logged — at all four layers. See [[Auth & Governance]] for full RBAC matrix and audit trail design.

---

## Related Notes

- [[Data Model]] — Database schemas (Postgres, Neo4j, Vector)
- [[Tech Stack]] — Technology choices & reasoning
- [[API Routes & Endpoints]] — Complete API documentation
- [[AI & ML Pipeline]] — Processing RAG, SQL translation, and analytics
- [[Roadmap & Phases]] — Step-by-step release schedule
