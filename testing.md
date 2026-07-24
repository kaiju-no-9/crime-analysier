# 🧪 Testing & Local Setup Guide

This guide provides step-by-step instructions on setting up **Nithya Drishti (Crime Intelligence Platform)** locally, running manual feature tests, and utilizing **Admin / SuperAdmin privileges** for testing and development.

---

## 📋 Prerequisites

Ensure you have the following installed on your system:
- **Node.js**: v18.0.0 or higher (`node -v`)
- **npm**: v9.0.0 or higher (`npm -v`)
- **Python**: v3.10 or higher (`python3 --version`)
- **Docker & Docker Compose** *(optional for mock frontend mode, required for full DB stack)*

---

## 🚀 Local Setup Instructions

### 1. Clone & Navigate to Repository
```bash
git clone <repository-url>
cd crime-analysier
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure `DEV_AUTH_BYPASS=true` is set in your `.env` file during local testing to enable instant persona role login without requiring external OAuth/Keycloak servers.

### 3. Install Workspace Dependencies

#### A. Node.js Frontend Dependencies
From the repository root:
```bash
npm install
```

#### B. Python API & ML Dependencies
Set up Python virtual environment and install requirements:
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

---

## 🏃 Running the Application

### Option A: Frontend Development Mode (Quick UI & Mock Testing)
If you are testing UI components, layouts, or mock data flow:
```bash
npm --prefix apps/web run dev
```
Open your browser at: **`http://localhost:5173`** (or port specified in terminal output).

> [!TIP]
> The frontend incorporates fallback mock data, so all pages, analytics, charts, graphs, and admin panels function fully even without active backend databases!

### Option B: Full Stack (Frontend + Python API + Databases)
1. **Start Docker Databases** (PostgreSQL + PostGIS, Neo4j, Redis):
   ```bash
   docker compose up -d
   ```
2. **Start FastAPI ML Engine**:
   ```bash
   source venv/bin/activate
   PYTHONPATH=packages/ml-models/api uvicorn main:app --reload --port 8000
   ```
   *(Or navigate into the API directory first: `cd packages/ml-models/api && uvicorn main:app --reload --port 8000`)*

3. **Start Node.js Express API** *(Optional)*:
   ```bash
   npm run dev --workspace=api
   ```

4. **Start Web Frontend**:
   ```bash
   npm --prefix apps/web run dev
   ```

---

## 🔑 How to Use Admin Access (Dev & Testing Mode)

The application includes built-in **SuperAdmin** and **Admin** roles for development and QA testing.

> [!IMPORTANT]
> Admin access grants **unrestricted access** to all modules, analytics tools, user directories, audit logs, and supervisor approval overrides across the entire application.

### 1-Click Quick Admin Login
1. Navigate to the Login Page at `http://localhost:5173/login`.
2. Look for the highlighted **"Dev & QA Admin Access"** banner at the top of the login choices.
3. Click the **`Admin Login`** button (or select the **`SuperAdmin`** persona card).
4. You will instantly be logged in with `SuperAdmin` privileges and redirected to the main workspace (`/chat`).

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🔑 Dev & QA Admin Access                   [FULL CONTROL]              │
│ Unlock all modules, analytics & admin privileges for testing            │
│                                                   [ 🛡️ Admin Login ]   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Role Hierarchy & Permissions

| Role | Access Level | Available Modules |
| :--- | :--- | :--- |
| 👑 **SuperAdmin** | **Full System Admin** | All routes, all analytics, admin user management, audit logs, full graph data, supervisor overrides. |
| 🛡️ **Supervisor** | Management & Audit | AI Chat, Case Search, Hotspot Map, Trends, Network Graph, User Directory, Audit Log. |
| 📊 **Policymaker** | Strategic & Policy | AI Chat, Case Search, Hotspot Map, Trends, Demographics, User Directory, Audit Log. |
| 🔍 **Analyst** | Intelligence & Trends | AI Chat, Case Search, Hotspot Map, Trends, Network Graph. |
| 👮 **Investigator** | Field & Case File | AI Chat, Case Search, Hotspot Map, Network Graph. |

### Verifying Admin Privilege Activation
When logged in as `SuperAdmin` or `Admin`:
- A green **`SuperAdmin Mode`** pill with a live pulse indicator appears at the top of the left sidebar.
- All sidebar navigation sections (**Workspace**, **Analytics**, **Intelligence**, **Administration**) are unlocked.
- Supervisor-level action badges and SHAP explanation cards in Case Detail views are fully accessible.

---

## 🧪 Manual Feature Testing Walkthrough

Follow this step-by-step test plan to manually verify all platform modules:

### 1. AI Chat & Query Assistant (`/chat`)
- **Action**: Type natural language prompts in English or Kannada:
  - *Example 1*: `"Summarize theft cases registered in Bengaluru South last week."`
  - *Example 2*: `"Show associate network for Ramesh Gowda."`
- **Verify**: Response generated with intent tag (`LOOKUP`, `GRAPH`, `ANALYTICS`), citation badges, and action chips.

### 2. Case Search & Intelligence Lookup (`/case/search`)
- **Action**: Search by FIR number (`FIR-2026-0892`), suspect name (`Ramesh Gowda`), or police station (`Koramangala`).
- **Verify**: Case cards filter dynamically with risk scores, FIR statuses, and clickable links to detailed case views (`/case/:caseId`).

### 3. Crime Hotspot Map (`/dashboard/hotspots`)
- **Action**: Open spatial analytics page. Select police divisions or date range filters.
- **Verify**: Interactive Leaflet map renders hotspot markers, intensity radiuses, and popup summary details.

### 4. Crime Trends & Forecasting (`/dashboard/trends`)
- **Action**: Inspect monthly crime distribution, time-of-day peak charts, and crime category comparisons.
- **Verify**: Recharts interactive tooltips and category filter toggles update smoothly.

### 5. Demographics Analysis (`/dashboard/demographics`)
- **Action**: Navigate to demographics dashboard (unlocked for `Policymaker`, `Admin`, `SuperAdmin`).
- **Verify**: Age distribution charts, socio-economic crime vulnerability correlations, and repeat offender metrics render cleanly.

### 6. Criminal Network Graph (`/network`)
- **Action**: Explore suspect-to-associate relationships, shared phone numbers, vehicle registrations, and co-accused links.
- **Verify**: Graph visualization interactive nodes, node selection side-panels, and degree centrality filters function correctly.

### 7. User Personnel Management (`/admin/users`)
- **Action**: Open `/admin/users` directory.
- **Verify**: System user list loads, displaying officer ranks, police stations, assigned roles, and the `O-5000: System Administrator (Dev Test)` account.

### 8. System Audit Log (`/admin/audit`)
- **Action**: Navigate to `/admin/audit`.
- **Verify**: Immutable audit records are displayed showing timestamp, officer ID, action type, IP address, and query intent.

---

## 🛠️ Build & Verification Commands

To run production build validation locally:

```bash
# Run TypeScript compilation check
npm --prefix apps/web run typecheck

# Run Vite production bundle build
npm --prefix apps/web run build
```

---

## ❓ Frequently Asked Questions (FAQ)

#### Q: How do I switch roles during testing?
**A**: Click the profile / logout button in the bottom left of the sidebar to return to the login screen, then select another persona role or click **Admin Login**.

#### Q: Can I run the web frontend without Docker or Python installed?
**A**: Yes! Running `npm --prefix apps/web run dev` starts the web app with built-in mock data fallbacks, allowing full UI testing without external services.

#### Q: How do I toggle between English and Kannada interface modes?
**A**: Click the language switcher pill (`🇬🇧 English` / `🇮🇳 ಕನ್ನಡ`) in the top navigation header bar.
