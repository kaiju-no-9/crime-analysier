---
tags:
  - roadmap
  - planning
  - phases
status: polished
created: 2026-07-09
updated: 2026-07-20
---

# 🗺️ Roadmap & Phases

Delivery is phased to **prove the core pipeline** before adding predictive capabilities. No phase ships predictive features without governance validation from the prior phase.

---

## Timeline Overview

```mermaid
gantt
    title Project Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1 — MVP
        Foundation & Setup           :a1, 2026-07-14, 14d
        Core Chat + RAG Pipeline     :a2, after a1, 14d
        MVP Polish & Demo            :a3, after a2, 14d
    section Phase 2 — Analytics
        Analytics Foundation          :b1, after a3, 14d
        Advanced Analytics            :b2, after b1, 14d
        Phase 2 Polish & Demo         :b3, after b2, 14d
    section Phase 3 — Predictive
        Financial Link Analysis       :c1, after b3, 14d
        Forecasting & Alerts          :c2, after c1, 14d
        Prod RBAC & Audit Tooling     :c3, after c2, 14d
        Final Polish & Launch         :c4, after c3, 14d
```

---

## Phase 1 — MVP (Weeks 1–6)

**Goal:** Prove the RAG + multilingual pipeline against real data with no predictive claims.

**Scope:**
- Conversational chatbot for CaseMaster / Accused / Victim / case-status queries.
- English + Kannada support (text and voice).
- Follow-up context retention across messages.
- Basic hotspot map (KDE on CaseMaster lat-long).
- Single-case network graph.
- PDF export of conversation transcript.

**Key Deliverables:**
- [ ] Database migrations (Prisma Migrate) covering 20+ tables (instead of 7).
- [ ] Seed ~15 lookup tables (CaseCategory, GravityOffence, CrimeHead, CrimeSubHead, Act, Section, Rank, Designation, UnitType, CasteMaster, ReligionMaster, OccupationMaster, CaseStatusMaster, State, District, Court)
- [ ] Express.js backend skeleton with Prisma database client connection.
- [ ] Set up Python ML Sidecar service stub container (FastAPI/Flask).
- [ ] RAG pipeline over CaseMaster.BriefFacts (Express routing queries to Python ML sidecar for embeddings).
- [ ] Text-to-SQL / Text-to-Cypher translation (Express routing queries to Python ML sidecar for SQL logic if needed).
- [ ] Multilingual translation pipeline (IndicTrans2 Kannada ↔ English)
- [ ] Voice ASR (IndicConformer for Kannada)
- [ ] Basic Chat UI (React / Next.js)
- [ ] Hotspot map layer (PostGIS + Leaflet/Mapbox)
- [ ] Single-case graph visualization (Neo4j + Cytoscape.js)
- [ ] PDF export of chat sessions
- [ ] Citation enforcement in prompt templates
- [ ] Basic audit logging

**Success Criteria:**
- Chatbot correctly answers 90%+ of test Case queries.
- Kannada round-trip works end-to-end (voice → text → process → text → voice).
- Every answer includes source citations.

---

## Phase 2 — Analytics (Weeks 7–12)

**Goal:** Analytical value without individual-level automated decisions.

**Scope:**
- Cross-case pattern and trend analytics.
- Demographic correlation dashboards (framed as correlation, NOT causation).
- Transparent repeat-offender flags (human-reviewed).

**Key Deliverables:**
- [ ] DBSCAN clustering for crime pattern identification
- [ ] Seasonal decomposition for time-series trends
- [ ] Correlation dashboards with census/NSSO data
- [ ] Repeat-offender flagging (logistic regression + SHAP)
- [ ] Human review workflow for risk flags
- [ ] Louvain community detection in network graph
- [ ] Network centrality analysis (betweenness, degree)
- [ ] Cross-case pattern search

**Success Criteria:**
- Analyst confirms detected patterns match domain knowledge.
- No risk flag goes unreviewed by a human.
- Demographic correlations include explicit caveats.

---

## Phase 3 — Advanced & Predictive (Weeks 13–20)

**Goal:** Full predictive and financial analytics, only after governance is hardened.

**Scope:**
- Financial / transaction link analysis.
- Forecasting & early-warning alerts.
- Full explainability & audit tooling.
- Production-grade RBAC (Keycloak integration).

**Key Deliverables:**
- [ ] Graph analytics over financial transaction metadata (Note: FINANCIAL_TRANSACTION is aspirational, not in current CCTNS schema)
- [ ] Time-series forecasting (Prophet / ARIMA per crime-type/hotspot)
- [ ] Alert system for advisory deviations
- [ ] Complete audit trail UI with search and export
- [ ] Keycloak RBAC integration with department identity system
- [ ] Full SHAP explainability for all model outputs
- [ ] Security audit and penetration testing

**Success Criteria:**
- Forecasting accuracy within pre-defined bounds.
- Every alert has explainable contributing factors.
- Full audit trail passes compliance review.

> [!warning] Phase 3 Gating
> Forecasting and risk-scoring require extra scrutiny and a measurable, pre-defined definition of success. Do NOT ship as a Phase 1 headline feature. See [[Research & Precedents]] for why systems that skipped this step got shut down.

---

## Related Notes

- [[Architecture Overview]] — System design this roadmap implements
- [[Work Structure & Task Board]] — Sprint-level task breakdown
- [[Testing Strategy]] — How we verify each phase
