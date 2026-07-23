---
tags:
  - project-management
  - tasks
  - team
  - sprints
status: active
created: 2026-07-09
updated: 2026-07-20
---

# 📋 Work Structure & Task Board

Team organization, sprint planning, and risk management for the Crime Intelligence Platform.

---

## Team Structure

| Role | Responsibility | Count |
|---|---|---|
| **Tech Lead** | Architecture decisions, code review, integration, stakeholder alignment | 1 |
| **Backend Developer** | Express.js, Prisma, API routes, middleware | 1–2 |
| **Frontend Developer** | React/Next.js UI, dashboards, chat interface, maps, graphs | 1–2 |
| **ML Engineer** | RAG pipeline, NLP queries, forecasting/pattern models, Python ML Sidecar | 1–2 |
| **DevOps Engineer** | Docker, Kubernetes, CI/CD pipelines, staging environments | 1 |
| **Data Engineer** | ETL pipelines, database modeling, data ingestion | 1 |
| **UI/UX Designer** | Interface designs, user studies, accessibility compliance | 1 |

---

## Sprint Plan

### Sprint 1 — Foundation (Weeks 1–2)

**Goal:** Dev environment running, database seeded, API skeleton up.

- [ ] Set up monorepo structure (see [[File & Folder Convention]])
- [ ] Provision PostgreSQL + PostGIS database
- [ ] Provision Neo4j graph database
- [ ] Set up Express.js project skeleton with Prisma Client
- [ ] Set up Next.js project skeleton
- [ ] Set up Python ML Sidecar microservice container stub
- [ ] Implement auth endpoints (`/auth/login`, `/auth/refresh`, `/auth/me`)
- [ ] Create Prisma Schema and Prisma Migrate for all core tables (20+ tables, including ~15 lookup tables)
- [ ] Seed CaseMaster with linked Accused, Victim, ComplainantDetails, ArrestSurrender, ActSectionAssociation records (50-100 cases)
- [ ] Set up Docker Compose for local dev environment
- [ ] Set up CI pipeline (lint + unit tests on PR)

---

### Sprint 2 — Core Chat + Data (Weeks 3–4)

**Goal:** User can ask a question and get a cited answer.

- [ ] Import Prisma Client from packages/db
- [ ] Implement Case CRUD API routes (see [[API Routes & Endpoints]])
- [ ] Build text-to-SQL pipeline for lookup queries (Note: schema is complex with 20+ tables and complex JOINs)
- [ ] Set up RAG pipeline: chunking → embedding → pgvector storage over CaseMaster.BriefFacts
- [ ] Build basic ChatInterface component
- [ ] Implement chat session management (create, list, get, delete)
- [ ] Integrate IndicTrans2 for Kannada ↔ English translation
- [ ] Build citation enforcement in prompt templates
- [ ] Implement audit logging middleware
- [ ] Write unit tests for text-to-SQL generation

---

### Sprint 3 — MVP Polish (Weeks 5–6)

**Goal:** Complete MVP ready for demo.

- [ ] Add voice input (IndicConformer ASR for Kannada)
- [ ] Build HotspotMap component (PostGIS KDE + Leaflet)
- [ ] Build single-case NetworkGraph (Neo4j + Cytoscape.js)
- [ ] Implement PDF export for chat sessions
- [ ] Build RBAC middleware with role matrix
- [ ] Write integration tests for full chat pipeline
- [ ] Prepare MVP demo
- [ ] Conduct user testing with 10 sample queries
- [ ] Fix bugs from user testing

---

### Sprint 4 — Analytics Foundation (Weeks 7–8)

- [ ] Implement DBSCAN crime pattern clustering
- [ ] Build time-series trend analytics endpoint
- [ ] Create TrendChart dashboard component
- [ ] Build HotspotMap filters (crime type, date range)
- [ ] Build demographic correlation views
- [ ] Implement Louvain community detection via Neo4j
- [ ] Create analytics dashboard page layout

---

### Sprint 5 — Advanced Analytics (Weeks 9–10)

- [ ] Build repeat-offender flagging model (XGBoost + SHAP)
- [ ] Implement SHAP explanation display component
- [ ] Create human review workflow UI for risk flags
- [ ] Build cross-case pattern search
- [ ] Implement network centrality analytics (betweenness, degree)
- [ ] Add network graph filtering and search

---

### Sprint 6 — Phase 2 Polish (Weeks 11–12)

- [ ] End-to-end testing across all user roles
- [ ] Performance optimization (query caching, index tuning)
- [ ] Security audit (OWASP Top 10 checklist)
- [ ] Documentation (API docs, user guide, admin guide)
- [ ] Phase 2 demo to stakeholders
- [ ] Collect feedback for Phase 3 planning

---

## Definition of Done

For any feature to be considered **done**:

- [ ] Code reviewed and approved by at least one peer.
- [ ] Unit tests written and passing (>80% coverage for new code).
- [ ] Integration test (if API endpoint).
- [ ] Audit logging verified (action logged with correct role/records).
- [ ] RBAC permissions verified (unauthorized access returns 403).
- [ ] Kannada language support verified (if user-facing text).
- [ ] Documentation updated.
- [ ] No critical lint warnings.

---

## Risk Register

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Schema complexity — 20+ tables with complex FK chains; text-to-SQL accuracy may be lower | 🔴 High | 🔴 High | Targeted fine-tuning of text-to-SQL, curated examples |
| LLM hallucination in case queries | 🔴 High | 🟡 Medium | Citation enforcement, confidence thresholds, human review |
| Bhashini API downtime | 🟡 Medium | 🟢 Low | Local fallback models, graceful degradation UI |
| Data quality issues in FIR records | 🔴 High | 🔴 High | Validation pipeline, data cleaning ETL, error reporting |
| Neo4j scale issues with large graphs | 🟡 Medium | 🟢 Low | Start with NetworkX prototype, migrate if needed |
| Bias in risk-flagging models | 🔴 High | 🟡 Medium | SHAP audit, demographic parity checks, human-in-the-loop |
| Government infra constraints | 🟡 Medium | 🟡 Medium | Docker-based portable deployment, minimal cloud dependencies |

---

## Related Notes

- [[Roadmap & Phases]] — Phase-level scope and timelines
- [[Testing Strategy]] — Quality assurance approach
- [[Tech Stack]] — Technology decisions
- [[File & Folder Convention]] — Codebase organization
