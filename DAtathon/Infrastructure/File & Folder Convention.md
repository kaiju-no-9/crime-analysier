---
tags:
  - structure
  - codebase
  - convention
status: draft
created: 2026-07-09
updated: 2026-07-20
---

# 📁 File & Folder Convention

The project uses a **monorepo** structure to keep frontend, backend, ML models, and infrastructure in a single repository.

---

## Monorepo Structure

```
crime-intelligence-platform/
├── apps/
│   ├── web/                        # Next.js frontend
│   │   ├── app/                    # App router pages
│   │   │   ├── login/
│   │   │   ├── chat/
│   │   │   ├── dashboard/
│   │   │   ├── network/
│   │   │   ├── fir/
│   │   │   └── admin/
│   │   ├── components/             # Reusable UI components
│   │   │   ├── chat/               # ChatInterface, MessageBubble, VoiceInput
│   │   │   ├── network/            # NetworkGraph, NodeDetail
│   │   │   ├── map/                # HotspotMap, TimeSlider
│   │   │   └── common/             # Button, Modal, CitationCard, RoleGuard
│   │   ├── hooks/                  # Custom React hooks
│   │   ├── lib/                    # API client, utils, constants
│   │   ├── stores/                 # Zustand stores
│   │   ├── styles/                 # Global CSS, theme tokens
│   │   └── types/                  # TypeScript type definitions
│   └── api/                        # Express.js backend
│       ├── src/
│       │   ├── index.ts                # Express application entry point
│       │   ├── config/                 # Environment configuration (env.ts)
│       │   ├── routes/                 # Express controllers (auth.ts, cases.ts, analytics.ts, lookup.ts)
│       │   ├── middleware/             # Role guards, query restriction, audit logs
│       │   ├── services/               # Core services (chat.service.ts, rag.service.ts, graph.service.ts)
│       │   ├── prompts/                # LLM prompt templates
│       │   └── tsconfig.json           # TypeScript settings
│       └── tests/                      # Jest test suite
├── packages/
│   ├── db/                         # Prisma database package
│   │   ├── prisma/
│   │   │   ├── schema.prisma           # Prisma database schema
│   │   │   └── migrations/             # SQL migration scripts
│   │   ├── index.ts                    # Exports instantiated Prisma client
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── ml-models/                  # Python ML Sidecar microservice
│   │   ├── app/
│   │   │   ├── main.py             # FastAPI/Flask app entry point
│   │   │   ├── hotspot/            # KDE + DBSCAN models
│   │   │   ├── forecasting/        # Prophet / ARIMA models
│   │   │   └── risk_flagging/      # XGBoost + SHAP
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   └── etl/                        # ETL pipelines
│       ├── postgres_to_neo4j.py    # Nightly graph rebuild
│       └── embed_documents.py      # Document → vector embedding
├── infra/
│   ├── docker/                     # Dockerfiles for each service
│   └── k8s/                        # Kubernetes manifests
├── docker-compose.yml              # Local development environment
├── .env.example                    # Environment variable template
└── README.md
```

---

## Naming Conventions

| Element | Convention | Example |
|---|---|---|
| React components | PascalCase | `ChatInterface.tsx` |
| React hooks | camelCase with `use` prefix | `useChatSession.ts` |
| API route files | snake_case | `analytics.ts` |
| Database tables | UPPER_SNAKE_CASE | `FINANCIAL_TRANSACTION` |
| API endpoints | kebab-case | `/api/v1/audit-log` |
| Environment variables | UPPER_SNAKE_CASE | `DATABASE_URL` |

---

## Environment Variables (.env)

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/crime_intel"
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=secret
REDIS_URL=redis://localhost:6379

# AI/ML
LLM_ENDPOINT=http://localhost:8080/v1
LLM_MODEL=mistral-7b
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2

# Bhashini / AI4Bharat
BHASHINI_API_KEY=your_key
BHASHINI_ENDPOINT=https://bhashini.gov.in/api

# Auth
KEYCLOAK_URL=http://localhost:8180
JWT_SECRET=your-secret-key

# App
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

---

## Related Notes

- [[Tech Stack]] — Technology choices behind this structure
- [[API Routes & Endpoints]] — Route handler organization
- [[Frontend Architecture]] — Frontend component structure
- [[Testing Strategy]] — Test file locations and conventions
