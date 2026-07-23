# Intelligent Conversational AI & Crime Analytics Platform — Solution Design

A natural-language interface and analytics layer over a state crime database, built as a RAG + knowledge-graph + geospatial/ML stack with governance running through every layer rather than added at the end.

---

## 1. Reference architecture

Four layers, bottom-up: data sources feed a knowledge layer, which feeds reasoning/analytics, which feeds the interface layer investigators actually use.

```mermaid
graph BT
    subgraph Data Sources
        A1[FIR and CCTNS records]
        A2[Biometrics: NAFIS]
        A3[Financial transactions]
        A4[Socio-economic and census data]
    end
    subgraph Knowledge Layer
        B1[Vector store - RAG]
        B2[Knowledge graph]
    end
    subgraph Reasoning and Analytics
        C1[NL query engine]
        C2[Stats and ML models]
        C3[Graph analytics]
    end
    subgraph Interface Layer
        D1[Conversational UI - EN/KN, text+voice]
        D2[Dashboards]
        D3[Network viewer]
    end
    A1 --> B1
    A2 --> B1
    A3 --> B1
    A4 --> B1
    A1 --> B2
    A2 --> B2
    A3 --> B2
    A4 --> B2
    B1 --> C1
    B2 --> C1
    B1 --> C2
    B2 --> C2
    B1 --> C3
    B2 --> C3
    C1 --> D1
    C2 --> D2
    C3 --> D3
```

**Governance is not a fifth box.** Every query is authenticated and role-scoped, every chatbot answer cites the record it drew from, and every access is logged — at all four layers, not bolted on afterward.

---

## 2. Phased roadmap

| Phase             | Scope                                                                                                                                                                                     | Why start here                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Phase 1 — MVP** | Chatbot for FIR/accused/victim/case-status queries in English + Kannada (text and voice), follow-up context, basic hotspot map, single-case network graph, PDF export of the conversation | Proves the RAG + multilingual pipeline against real data with no predictive claims yet |
| **Phase 2**       | Cross-case pattern/trend analytics, demographic correlation dashboards (framed as correlation, not causation), transparent repeat-offender flags reviewed by a human                      | Analytical value without individual-level automated decisions                          |
| **Phase 3**       | Financial/transaction link analysis, forecasting and early-warning alerts, full explainability and audit tooling, production-grade RBAC                                                   | Only after Phases 1–2 are validated and governance-hardened                            |

---

## 3. Capability-to-technique mapping

| Capability | Lightweight technique for a first version |
|---|---|
| Conversational interface | RAG over the structured DB (retrieval + text-to-SQL/Cypher translation); Bhashini/AI4Bharat/IndicTrans2 for Kannada; ASR for voice; chat transcript exported to PDF |
| Criminal network analysis | Knowledge graph (Neo4j / NetworkX for a prototype) linking accused, victims, locations, financial accounts; community detection (Louvain) to surface clusters |
| Crime pattern & trend analytics | Kernel density estimation / DBSCAN on FIR lat-long for hotspots; seasonal decomposition for time trends |
| Sociological insights | Join crime layers with open census/NSSO data at ward/taluk level; report as correlation with explicit caveats |
| Offender profiling | Interpretable models only (logistic regression or gradient-boosted trees with SHAP) for a risk *flag*, never a black-box score |
| Investigator decision support | LLM-generated case summaries/timelines from case-diary text; embedding-similarity search for "find similar past cases" |
| Financial crime link analysis | Graph analytics over account/transaction metadata; flag high-centrality nodes for human review |
| Forecasting & early warning | Time-series baselines (Prophet/ARIMA) per crime-type/hotspot; alerts framed as advisory deviations, not directives |
| Explainable AI | Every answer cites its source record; every risk flag shows contributing factors |
| RBAC & governance | Tiered roles, full audit log, India-hosted deployment for sensitive PII |

---

## 4. Core data model

The system of record — canonical, lives in PostgreSQL (+ PostGIS for `LOCATION`).

```mermaid
erDiagram
  FIR ||--o{ CASE_PERSON : involves
  PERSON ||--o{ CASE_PERSON : appears_as
  FIR }o--|| LOCATION : occurred_at
  FIR ||--o{ CASE_DIARY : has
  PERSON ||--o{ FINANCIAL_TRANSACTION : linked_to
  OFFICER ||--o{ FIR : investigates
  FIR {
    string fir_number PK
    string police_station
    date date_filed
    string crime_type
    string status
  }
  PERSON {
    string person_id PK
    string name
    string role
    date dob
  }
  CASE_PERSON {
    string fir_number FK
    string person_id FK
    string role_in_case
  }
  LOCATION {
    string location_id PK
    float latitude
    float longitude
    string ward
  }
  FINANCIAL_TRANSACTION {
    string txn_id PK
    string person_id FK
    float amount
    date txn_date
  }
  OFFICER {
    string officer_id PK
    string name
    string rank
  }
  CASE_DIARY {
    string entry_id PK
    string fir_number FK
    date entry_date
  }
```

Two more stores are *derived* from this data, not primary write targets:

- **Graph store (Neo4j)** — the same person↔person and person↔transaction relationships, rebuilt on a schedule (nightly is fine to start), used for community detection, centrality, and shortest-path queries that would be painful as recursive SQL joins.
- **Vector store (pgvector to start, Milvus/Weaviate at scale)** — embeddings of case-diary text, chargesheets, and judgments, powering "find similar past cases."

---

## 5. Request lifecycle

```mermaid
graph TD
    A[User query - text or voice, EN/KN] --> B[Understand - ASR, translate, extract intent]
    B --> C[Route and retrieve - SQL / graph / RAG]
    C --> D[Synthesize answer - LLM + citations]
    D --> E[Deliver and log - translate back, audit entry]
```

1. **User query** — typed or spoken, English or Kannada. Voice goes through ASR first (AI4Bharat/Bhashini already handle Kannada, so no speech model needs training from scratch).
2. **Understand** — translate to a canonical working language if needed; intent classification + entity extraction (NER pulls FIR numbers, names, dates, place names).
3. **Route & retrieve** — the branch point:
   - Lookup queries ("status of FIR 114/2026") → text-to-SQL against Postgres
   - Relationship queries ("who else is linked to this accused") → Cypher against the graph store
   - Open/analytical queries ("similar cases," "why did burglaries spike in this ward") → RAG against the vector store, plus the analytics module for pattern/trend questions
4. **Synthesize** — the LLM composes the answer; every factual claim is tagged with the record ID it came from, as a hard constraint on the prompt template, not an afterthought.
5. **Deliver & log** — translate back and speak the response if voice was used; write an immutable audit entry (who, what role, what records touched) regardless of channel.

---

## 6. Tech stack

| Layer | Component | Suggested tools | Why |
|---|---|---|---|
| Frontend | Chat UI, dashboards, network viewer | React/Next.js, Recharts/D3, Cytoscape.js or vis.js | Purpose-built for "click a node, see connections" |
| API/orchestration | Request router, session state | FastAPI or Node/Express, Redis | Redis keeps follow-up-question context cheap |
| LLM/reasoning | Query understanding, RAG synthesis, text-to-SQL | Hosted LLM API under a data-processing agreement, or a self-hosted open-weight model (Llama/Mistral-class) | FIR/victim data sensitivity usually pushes toward on-prem or gov-cloud inference — confirm with IT/legal early, it shapes everything downstream |
| Structured data | FIR, person, case tables | PostgreSQL + PostGIS | Geospatial hotspot/KDE queries built in |
| Graph | Network/relationship analysis | Neo4j (or NetworkX for a prototype) | Community detection, centrality, shortest-path |
| Vector/RAG | Semantic search over case text | pgvector to start; Milvus/Weaviate if scale demands | Start simple, migrate only if needed |
| Multilingual | Kannada ⇄ English, ASR, TTS | AI4Bharat / Bhashini (IndicTrans2, IndicConformer, IndicTTS) | Government-backed infrastructure already exists |
| Analytics/ML | Hotspots, forecasting, risk flags | scikit-learn, XGBoost + SHAP, Prophet, NetworkX/igraph | SHAP makes the risk-flag explainable, not a black box |
| Auth | Login, RBAC | Keycloak or OAuth2 + custom middleware | Integrate with the department's existing identity system |
| Audit | Immutable access log | Append-only Postgres table with hash-chaining, or a dedicated log store | Needs to survive a legal challenge to the system's outputs |
| Deployment | Hosting | Docker/Kubernetes on the state data center or NIC MeghRaj | Keeps FIR data within a government-controlled environment |

---

## 7. Non-functional design

**Role-based access — starting matrix:**

| Role | Can do |
|---|---|
| Investigator | Read/write own assigned cases; chatbot scoped to their station's jurisdiction |
| Analyst | Cross-case read access, run pattern/network analytics, cannot edit case records |
| Supervisor | All of the above, plus approve/override risk flags, view unit audit logs |
| Policymaker | Aggregate, anonymized statistics only — no identifiable FIR/person-level data |

**Audit trail** — every query, the role that made it, and every record it touched, logged immutably. This is what turns "the AI said so" into something that survives a court challenge or an RTI request.

**Explainability as a hard constraint** — the "cite your source record" rule is enforced in the prompt template itself; a generated answer without a citation is rejected or flagged, not shipped.

**Deployment** — host within a government-controlled environment (state data center or MeghRaj) rather than a general-purpose public cloud; keep LLM inference on-prem or under a formal data-processing agreement.

---

## 8. International & domestic precedents

**United States.** PredPol (later Geolitica), developed with the LAPD, became the most widely used predictive-policing algorithm by 2020, adapting a model built for earthquake-aftershock forecasting. LAPD dropped it in 2020 after its own audit found no evidence it reduced crime; Santa Cruz became the first US city to ban predictive policing that year. A 2023 investigation of its use in Plainfield, NJ found a success rate under half a percent, and the company shut down at the end of 2023, with SoundThinking absorbing its assets into a person-based successor, Crime Tracer, now used in 250+ jurisdictions. A RAND-style controlled trial in Shreveport found no meaningful crime reduction from a similar in-house model, and researchers showed that feeding historical drug-arrest data into such an algorithm concentrates patrols in predominantly Black neighborhoods regardless of actual crime distribution — because the model learns from where police already looked.

The more durable example is **NYPD's Patternizr**, still active: a similarity-matching tool (not a predictor) that scores historical burglary/robbery/larceny records against a "seed" complaint, always reviewed by a human analyst before a pattern is confirmed. It's deliberately narrow in scope and its methodology was published openly.

**United Kingdom.** Durham Constabulary's Harm Assessment Risk Tool (HART), built with Cambridge University from 2016, classified arrestees into risk tiers to decide diversion-program eligibility. It used postcode as a predictor, flagged even in 2017 as a proxy for deprivation risking a feedback loop. Durham stopped using it in September 2020, citing the ongoing resources needed to keep it compliant with ethical and legal oversight.

**Netherlands.** The Crime Anticipation System (CAS) predicted crime probability in 125m grid squares nationwide from 2017 until police discontinued it in December 2025, stating its operational value was unclear because there were never clear goals or measurable success criteria.

**EU regulatory response.** The EU AI Act, enforceable since February 2025, prohibits AI systems predicting an individual's criminal risk through profiling without human assessment of verifiable facts, backed by fines up to €35 million or 7% of global turnover.

**China.** Systems like the Integrated Joint Operations Platform (IJOP) in Xinjiang and Zhejiang's Police Cloud drive predictive policing at national scale alongside nationwide facial-recognition networks. Human Rights Watch's investigation found IJOP compiles "suspicious persons" lists from data collected largely without consent, disproportionately targeting Uyghur and other Turkic Muslim minorities, with people flagged for lawful, non-violent behavior — the clearest illustration of why RBAC, audit, and explainability aren't compliance checkboxes but the line between an investigative tool and a surveillance apparatus.

**India — building blocks to integrate with, not duplicate.**
- **CCTNS**, launched after the 2008 Mumbai attacks, connects 17,792 police stations nationwide as of January 2026 — likely already the backbone of your state's database.
- **NAFIS**, the national fingerprint system, crossed 1.06 crore records by October 2024; Delhi Police's Crime Kundli (June 2025) shows where multi-biometric profiling is headed nationally, though it has also drawn a constitutional challenge over biometric collection without clear legal safeguards.
- **Bhashini**, India's government multilingual AI mission, already supports Kannada among 22 languages; UP Police's 112 emergency helpline uses Bhashini's CONVERSE feature for multilingual assistance — a directly reusable template for the Kannada chatbot requirement.

### Cross-cutting lesson

Systems that got shut down (PredPol/Geolitica in most cities, HART, CAS) were person- or place-level *predictions* with weak accuracy, unclear success metrics, and demographic proxies baked in. The one still running (Patternizr) is narrower: pattern-*matching* against history, always human-reviewed, methodology published. For an introductory build, treat true forecasting/risk-scoring as a Phase 3 capability with extra scrutiny and a measurable, pre-defined definition of success — not a Phase 1 headline feature.

---

## Sources

- Geolitica / PredPol history and discontinuation: [Wikipedia — Geolitica](https://en.wikipedia.org/wiki/Geolitica), [R Street Institute](https://www.rstreet.org/commentary/what-works-in-american-policing-part-6-predictive-policing-promise-pitfalls-and-the-limits-of-algorithmic-forecasting/), [American University JGSPL](https://jgspl.org/the-future-of-ai-in-predictive-policing-increasingly-sophisticated-predictive-policing-models-and-their-fourth-amendment-constitutionality/)
- NYPD Patternizr: [Route Fifty](https://www.route-fifty.com/digital-government/2019/04/nypds-machine-learning-software-spots-crime-patterns/298230/), [Governing](https://www.governing.com/archive/gov-new-york-police-nypd-data-artificial-intelligence-patternizr.html)
- Durham HART: [Fair Trials](https://www.fairtrials.org/articles/news/foi-reveals-over-12000-people-profiled-by-flawed-durham-police-predictive-ai-tool/), [Police Professional](https://policeprofessional.com/news/artificial-intelligence-marginally-better-at-predicting-reoffending/)
- Netherlands CAS discontinuation: [NL Times](https://nltimes.nl/2026/02/27/dutch-police-discontinue-controversial-crime-predicting-algorithm-cas)
- EU AI Act and predictive policing overview: [Wikipedia — Predictive policing](https://en.wikipedia.org/wiki/Predictive_policing)
- China IJOP / Zhejiang Police Cloud: [Human Rights Watch](https://www.hrw.org/news/2018/02/27/china-big-data-fuels-crackdown-minority-region), [Oxford Institute for Technology and Justice](https://www.techandjustice.bsg.ox.ac.uk/research/china)
- CCTNS: [Tech Observer](https://techobserver.in/news/egov/17792-police-stations-using-cctns-for-real-time-crime-tracking-digital-citizen-services-320917/), [Digital Police Portal](https://digitalpolice.gov.in/DigitalPolice/AboutUs)
- NAFIS / Crime Kundli: [Budding Forensic Expert](https://www.buddingforensicexpert.in/2026/05/why-afis-is-being-replaced-by-crime-kundli.html)
- Bhashini: [bhashini.gov.in](https://bhashini.gov.in/), [PIB press release](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2093333&reg=3&lang=2)
