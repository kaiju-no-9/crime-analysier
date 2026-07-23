---
tags:
  - ai
  - ml
  - rag
  - nlp
  - pipeline
status: draft
created: 2026-07-09
updated: 2026-07-20
---

# 🧠 AI & ML Pipeline

The AI/ML layer powers the platform's conversational interface, semantic search, and analytical capabilities. Every model output is explainable and citable.

---

## Pipeline Overview

```mermaid
flowchart LR
    A[User Input] --> B[Language Detection]
    B --> C{Kannada?}
    C -- Yes --> D[ASR if voice]
    D --> E[Translate KN→EN]
    C -- No --> F[Intent Classification]
    E --> F
    F --> G[Entity Extraction / NER]
    G --> H{Query Type?}
    H -- Lookup --> I[Text-to-SQL → PostgreSQL]
    H -- Relationship --> J[Text-to-Cypher → Neo4j]
    H -- Analytical --> K[RAG → Vector Store]
    I --> L[LLM Synthesis + Citations]
    J --> L
    K --> L
    L --> M{Kannada user?}
    M -- Yes --> N[Translate EN→KN + TTS]
    M -- No --> O[Response]
    N --> O
```

### NER Entities

The Entity Extraction / NER step identifies the following key schema-aligned entities:
- **CrimeNo** (18-digit: 1-digit CaseCategory + 4-digit DistrictID + 4-digit UnitID + 4-digit Year + 5-digit Serial)
- **CaseNo** (YYYY+5-digit)
- **AccusedName**
- **VictimName**
- **ComplainantName**
- **Unit.UnitName**
- **Act.ShortName**
- **Section.SectionCode**
- **DistrictName**
- **CourtName**

---

## RAG Pipeline

### Document Ingestion

```mermaid
flowchart LR
    A[CaseMaster.BriefFacts / ChargesheetDetails] --> B[Chunking]
    B --> C[Embedding Generation]
    C --> D[pgvector Storage]
    B -- "512 tokens, 50-token overlap" --> C
    C -- "sentence-transformers / IndicBERT" --> D
```

| Parameter | Value | Rationale |
|---|---|---|
| Sources | `CaseMaster.BriefFacts`, `ChargesheetDetails` | `BriefFacts` is an NVARCHAR(MAX) case summary. No separate case diary table exists. |
| Source Types | `brief_facts`, `chargesheet` | Differentiates context origins. |
| Chunk size | 512 tokens | Balances context vs. specificity |
| Overlap | 50 tokens | Prevents information loss at boundaries |
| Embedding model | `all-MiniLM-L6-v2` or `IndicBERT` | Multilingual support, fast inference |
| Vector dimensions | 384 or 768 | Model output size |
| Top-k retrieval | 5 | Sufficient context without noise |
| Similarity metric | Cosine similarity | Standard for text embeddings |

### Retrieval & Generation

1. **Retrieve** — Top-k=5 chunks via cosine similarity from pgvector.
2. **Augment** — Inject retrieved chunks into LLM prompt with strict citation templates.
3. **Generate** — LLM composes answer with mandatory source references.

> [!important] Citation Enforcement
> The prompt template mandates: **every factual claim must cite its source record ID.** Answers without citations are rejected at the application layer, not shipped. This is a hard architectural constraint, not a "nice to have."

---

## Text-to-SQL / Text-to-Cypher

### Approach

1. **Schema injection** — Database/graph schema is included in the LLM prompt context.
    - *Text-to-SQL*: Covers 20+ tables with many FK chains. Multi-table JOINs are common.
    - *Note on CrimeNo*: Handled as an 18-digit composite (1-digit CaseCategory + 4-digit DistrictID + 4-digit UnitID + 4-digit Year + 5-digit Serial).
    - *Text-to-Cypher*: Nodes use labels: `Case`, `Accused`, `Victim`, `Complainant`, `Employee`, `Unit`, `Court`.
2. **Query generation** — LLM generates parameterized SQL or Cypher.
3. **Validation** — Generated query is validated (parameterized, no injection risk).
4. **Execution** — Query runs against PostgreSQL or Neo4j.
5. **Fallback** — If confidence < threshold, ask user to rephrase.

---

## Multilingual Pipeline

### Stack: AI4Bharat / Bhashini Ecosystem

| Component | Tool | Purpose |
|---|---|---|
| ASR | IndicConformer | Kannada speech → text |
| Translation | IndicTrans2 | Kannada ↔ English |
| TTS | IndicTTS | Text → Kannada speech |

> [!tip] Bhashini Integration
> UP Police's 112 emergency helpline already uses Bhashini's CONVERSE feature for multilingual assistance — this is a directly reusable template for our Kannada chatbot. See [[Research & Precedents]].

---

## Analytics Models

### Hotspot Detection (Phase 1)

- **Method**: Kernel Density Estimation (KDE) on FIR lat-long.
- **Clustering**: DBSCAN for crime pattern identification.
- **Data source**: `CaseMaster.latitude` and `CaseMaster.longitude` (via PostGIS geospatial queries).
- **Output**: Heatmap layers for frontend map component.

### Time-Series Trends (Phase 2)

- **Method**: Seasonal decomposition per crime-type and ward.
- **Input**: Aggregated FIR counts by (crime_type, ward, month).
- **Output**: Trend lines, seasonal patterns, anomaly flags.

### Repeat-Offender Flagging (Phase 2)

- **Model**: Logistic regression or XGBoost.
- **Interpretability**: SHAP values for every flag.
- **Output**: Risk *flag* (not a score) — always human-reviewed.

> [!warning] Explainability Mandate
> No black-box scores. Every risk flag shows its contributing factors via SHAP. Human review is mandatory before any action. See [[Auth & Governance]] for the review workflow.

---

## Related Notes

- [[Architecture Overview]] — Where the AI/ML layer sits
- [[Data Model]] — Schemas that feed the models
- [[Tech Stack]] — ML tools and infrastructure
- [[Auth & Governance]] — Explainability and human review requirements
- [[Research & Precedents]] — Why we avoid black-box predictions
