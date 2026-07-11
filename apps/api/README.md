# 🧠 apps/api — Backend API Service (Express + TypeScript)

This is the Express-based backend application representing the **Reasoning & Analytics Layer** of the platform.

---

## 🛠️ Tech Stack & Key Services

* **API Core**: Express.js with TypeScript (RESTful API with type safety).
* **ORM & Database**: Prisma + PostgreSQL (structured data & geospatial queries).
* **Graph Engine**: Neo4j community/shortest-path Cypher endpoints.
* **Cache & Session Management**: Redis for cheap and quick chat history buffer tracking.
* **Task Management**: BullMQ + Redis for asynchronous background jobs (ETL, report generation, analytics).
* **Auth Provider**: Keycloak token checking and custom role middleware validation.

---

## 📁 Directory Structure

```
apps/api/
├── src/
│   ├── index.ts                # Express application entry point
│   ├── config/                 # Environment configuration settings
│   │   └── env.ts              # .env parsing and validation
│   ├── routes/                 # Route/controller handlers
│   │   ├── auth.ts             # Keycloak RBAC validators
│   │   ├── chat.ts             # Conversational agent query stream
│   │   ├── fir.ts              # Case retrieval and timelines
│   │   └── analytics.ts        # Crime hotspots, forecasting, and graphs
│   ├── models/                 # Prisma client (from packages/db)
│   ├── services/               # Core business/reasoning logic
│   │   ├── chat.service.ts     # Natural language query router (SQL/Cypher/Vector)
│   │   ├── rag.service.ts      # pgvector search queries
│   │   └── graph.service.ts    # Neo4j query generator and analyzer
│   ├── middleware/             # Role scoping, query restrictions, and audit logs
│   └── prompts/                # Structured templates for prompt generation (RAG, translation)
├── tests/                      # Jest unit and integration suites
└── tsconfig.json               # TypeScript configuration
```

---

## 🚀 Running the API

Install dependencies and start the development server:
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The API will be available at [http://localhost:8000](http://localhost:8000).
