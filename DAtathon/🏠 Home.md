---
tags:
  - home
  - moc
  - dashboard
aliases:
  - Index
  - Dashboard
created: 2026-07-09
---

# 🏠 Crime Intelligence Platform — Project Vault

> This vault is the **second brain** for the Intelligent Conversational AI & Crime Analytics Platform — a natural-language interface and analytics layer over a state crime database, built as a RAG + knowledge-graph + geospatial/ML stack with governance baked into every layer.

---

## 🗂️ Vault Navigation

| Area | Note | Description |
|---|---|---|
| 📐 Architecture | [[Architecture Overview]] | System design & reference architecture |
| 🗺️ Roadmap | [[Roadmap & Phases]] | Phased delivery plan (MVP → Phase 3) |
| 🔌 API | [[API Routes & Endpoints]] | All REST endpoints & contracts |
| 🗄️ Data | [[Data Model]] \| [[Knowledge Graph Implementation]] | Core schemas & python ETL logic |
| 🧠 AI/ML | [[AI & ML Pipeline]] | RAG, NLP, forecasting, explainability |
| 🎨 Frontend | [[Frontend Architecture]] \| [[User Experience & Interaction]] | React/Next.js, dashboards, chat UI |
| 🔐 Governance | [[Auth & Governance]] | RBAC, audit trail, compliance |
| 🛠️ Stack | [[Tech Stack]] | Full stack choices & rationale |
| 📋 Tasks | [[Work Structure & Task Board]] | Team breakdown & sprint plan |
| 📚 Research | [[Research & Precedents]] | International case studies & lessons |
| 🧪 Testing | [[Testing Strategy]] | Unit, integration, E2E plans |
| 📁 Codebase | [[File & Folder Convention]] | Monorepo organization |

---

## 📊 Project Status

> [!info] Current Phase
> **Phase 1 — MVP:** Conversational chatbot + basic hotspot map
> Target: Weeks 1–6

> [!tip] Quick Links
> - Original Design Doc: [[crime-intelligence-platform-design]]

---

## 📝 Recent Updates

- `2026-07-09` — Vault initialized, project structure distributed across MOC folders
- `[ ]` Complete Phase 1 MVP sprint planning
- `[ ]` Finalize tech stack decisions with team
- `[ ]` Set up development environment

---

## 🏗️ Reference Architecture

```mermaid
graph BT
    subgraph Data Sources
        A1[FIR / CCTNS]
        A2[Biometrics / NAFIS]
        A3[Financial Txns]
        A4[Census / Socio-economic]
    end
    subgraph Knowledge Layer
        B1[Vector Store — RAG]
        B2[Knowledge Graph]
    end
    subgraph Reasoning & Analytics
        C1[NL Query Engine]
        C2[Stats & ML Models]
        C3[Graph Analytics]
    end
    subgraph Interface Layer
        D1[Chat UI — EN/KN]
        D2[Dashboards]
        D3[Network Viewer]
    end
    A1 --> B1 & B2
    A2 --> B1 & B2
    A3 --> B1 & B2
    A4 --> B1 & B2
    B1 --> C1 & C2 & C3
    B2 --> C1 & C2 & C3
    C1 --> D1
    C2 --> D2
    C3 --> D3
```

> [!warning] Governance is NOT a fifth box
> Every query is authenticated and role-scoped. Every chatbot answer cites the record it drew from. Every access is logged — at all four layers.
