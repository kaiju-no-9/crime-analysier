# 🧪 Testing & Local Setup Guide

This guide provides step-by-step instructions on setting up **CACIP / Nithya Drishti (Crime Intelligence Platform)** locally, populating test database records, running end-to-end service layers, and executing manual feature verification across all analytics, AI chat, and network graph modules.

---

## 📋 Prerequisites

Ensure you have the following installed on your system:
- **Node.js**: v18.0.0+ (`node -v`) or **Bun**: v1.0+ (`bun -v`)
- **Python**: v3.10+ (`python3 --version`)
- **PostgreSQL Database**: Running on `localhost:5432` with database `crime_intel`
- **Neo4j Database** *(Optional)*: Running on `bolt://localhost:7687`

---

## 🚀 Local Setup & Database Seeding

### 1. Configure Environment Variables
Ensure `.env` in the repository root contains:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/crime_intel"
CORS_ORIGIN="http://localhost:5173"
OPENROUTER_API_KEY="your-openrouter-api-key"
NEO4J_URI="bolt://localhost:7687"
NEO4J_USER="neo4j"
NEO4J_PASSWORD="password"
```

### 2. Populate PostgreSQL Database (880+ Seed Records)
To populate all PostgreSQL tables with 883 FIR records, Accused, Victims, Complainants, Arrest Records, Chargesheets, Audit Logs, and Chat Sessions:
```bash
# Generate Prisma Client
cd packages/db
npx prisma generate

# Seed Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/crime_intel" bun run prisma/seed.ts
```

---

## 🏃 Running Service Stack

Launch the 3 core service layers in separate terminal tabs:

### 1. Python FastAPI ML Sidecar & AI Engine (Port 8000)
```bash
OPENROUTER_API_KEY="YOUR_OPENROUTER_API_KEY"
 PYTHONPATH=packages/ml-models/api:packages/etl venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Express API Gateway (Port 3000)
```bash
bun --cwd apps/api run dev
```

### 3. Vite React Web Frontend (Port 5173)
```bash
bun --cwd apps/frontend run dev
```
Open your browser at: **`http://localhost:5173`**

---

## 🧪 Manual Feature Testing Walkthrough

Follow this step-by-step test plan to manually verify all platform modules:

### 1. Crime Hotspot Map (`http://localhost:5173/analytics/hotspots`)
- **Backend Endpoint**: `GET /api/v1/analytics/hotspots`
- **Actions**:
  1. Change **District** selector (*Bengaluru City [district_id=1], Mysuru City [district_id=2]*).
  2. Change **Category** (*All, Property Crimes, Person Crimes*) or **Time Window** (*Last 30 Days, 90 Days, 1 Year*).
  3. Toggle model clustering engine between **DBSCAN ML** and **SQL Grid**.
  4. Hover/click map pins or hotspot cards to center the Leaflet CartoDB map view (`flyTo`).
- **Verify**:
  - High-density hotspots (`>100 cases`) render glowing red SVG pulse pins.
  - Floating map stats display active cluster count and total analyzed cases.
  - Sidebar drawer displays linked FIR numbers with direct links to case search.

---

### 2. Crime Trends & Anomaly Detection (`http://localhost:5173/analytics/trends`)
- **Backend Endpoint**: `GET /api/v1/analytics/trends`
- **Actions**:
  1. Toggle time granularity (*Day, Week, Month, Year*).
  2. Filter by District (*All Districts, Bengaluru City*).
- **Verify**:
  - Recharts Area Chart plots monthly case registrations grouped by crime major head (*Crimes Against Property, Crimes Against Person*).
  - Python STL seasonal decomposition model renders detected anomaly spikes (*e.g. +455% deviation*).
  - AI Temporal Summary card displays seasonal trend breakdown.

---

### 3. Risk-Flagged Suspects (`http://localhost:5173/analytics/risk-flags`)
- **Backend Endpoint**: `GET /api/v1/analytics/risk-flags`
- **Actions**:
  1. Inspect XGBoost repeat offender list.
  2. Toggle **"Show only unreviewed"** checkbox.
  3. Click **Approve Flag** or **Dismiss** buttons to log reviewer decision.
- **Verify**:
  - SHAP algorithmic attribute factors render human-readable explanations (*e.g., "involved in 3 distinct crime types", "5 prior cases on record"*).
  - Status updates instantly to **Reviewed**.

---

### 4. Interactive Network Graph & Table (`http://localhost:5173/network`)
- **Backend Endpoint**: `GET /api/v1/cases/:id/network`
- **Actions**:
  1. Switch between **Graph** and **Table** view modes using the top-right view switcher buttons.
  2. Select target case FIR from the **Target Case** dropdown.
  3. Filter nodes using the **"Filter entity node..."** search bar.
  4. **Drag and move** any entity node (*Accused, Victim, Complainant, Case, Officer*) around the SVG canvas.
  5. Use zoom controls (**`+`**, **`-`**, **`Reset`**, or mouse wheel) and pan the canvas background.
- **Verify**:
  - Shape and color-coded entity nodes (*Accused [Red], Victim [Teal], Complainant [Amber], Case [Blue], Officer [Purple]*).
  - Animated glowing edge signals move along relationship lines.
  - Selecting any node populates the right-hand **Entity Intelligence Details Panel**.

---

### 5. AI Chat & Citation Intelligence Drawer (`http://localhost:5173/chat`)
- **Backend Endpoint**: `POST /api/v1/chat/query`
- **Actions**:
  1. Submit natural language questions in English or Kannada:
     - *"Where are the primary crime hotspots in Bengaluru City"*
     - *"Summarize recent vehicle thefts in East Zone"*
  2. Hover cursor over citation chips (*e.g., FIR #1044300003202600874*).
  3. Click citation chip or **"Open Incident Drawer"** button.
- **Verify**:
  - OpenRouter LLM returns full natural language answers with source FIR citations.
  - Citation popovers asynchronously load live PostgreSQL `briefFacts` incident narratives.
  - Clicking citations opens the **Slide-Over Incident Intelligence Drawer** with full case details and IPC sections.

---

### 6. Relational-to-Graph ETL Sync (`POST /api/v1/etl/run`)
- **Endpoint**: `POST http://localhost:3000/api/v1/etl/run`
- **Action**: Trigger full database re-indexing:
  ```bash
  curl -X POST http://localhost:3000/api/v1/etl/run
  ```
- **Verify**: Output returns `{ "status": "ok", "neo4j": { "status": "ok", "records_synced": 883 }, "embeddings": { "chunks_embedded": 883 } }`.

---

## 🛠️ Verification & Build Commands

To validate full production compilation without errors:

```bash
# Verify Frontend Build
bun --cwd apps/frontend run build

# Verify Express API Gateway Build
bun --cwd apps/api run build
```

method : 
1. 
bun run dev
2.
PYTHONPATH=packages/ml-models/api ./venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000


