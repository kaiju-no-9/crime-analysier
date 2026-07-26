# Zoho Catalyst Deployment Runbook

> **Platform**: Zoho Catalyst  
> **Project**: Crime Analyser Intelligence Platform  
> **Last updated**: 2026-07-26

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Zoho Catalyst                               │
│                                                                     │
│  ┌──────────────────────┐    ┌────────────────────────────────────┐ │
│  │  Web Client Hosting  │    │         AppSail Services           │ │
│  │  (React + Vite SPA)  │───▶│  crime-analyser-api  (Express/Bun) │ │
│  └──────────────────────┘    │  crime-analyser-ml   (FastAPI)     │ │
│                              └─────────────────┬──────────────────┘ │
│                                                │                    │
└────────────────────────────────────────────────┼────────────────────┘
                                                 │
           ┌─────────────────┬───────────────────┼──────────────────┐
           ▼                 ▼                   ▼                  ▼
    ┌─────────────┐  ┌──────────────┐   ┌──────────────┐  ┌─────────────────┐
    │  Neon.tech  │  │  Neo4j Aura  │   │Catalyst Cache│  │   Keycloak      │
    │  PostgreSQL │  │  (Graph DB)  │   │  (Redis)     │  │  (Railway.app)  │
    └─────────────┘  └──────────────┘   └──────────────┘  └─────────────────┘
```

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Docker | 24+ | [docs.docker.com](https://docs.docker.com/get-docker/) |
| Bun | 1.3.10+ | `curl -fsSL https://bun.sh/install \| bash` |
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Catalyst CLI | latest | `npm install -g catalyst-cli` |

---

## Step 1 — External Services Setup

### 1.1 PostgreSQL on Neon.tech (Free Tier)

1. Sign up at [neon.tech](https://neon.tech)
2. Create project: `crime-analyser`
3. In the SQL editor, enable extensions:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
4. Copy the **Connection String** (keep this as your `DATABASE_URL`)
5. Run Prisma migrations:
   ```bash
   DATABASE_URL="<neon-connection-string>" bun run --filter=db migrate:deploy
   ```

### 1.2 Neo4j Aura Free

1. Go to [neo4j.com/cloud/aura](https://neo4j.com/cloud/aura)
2. Click **Create Free Database**
3. Note the `bolt://` URI, username (`neo4j`), and generated password
4. Keep these as `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`

### 1.3 Keycloak on Railway.app

1. Go to [railway.app](https://railway.app) → New Project → Deploy from template → search **Keycloak**
2. Deploy it and note the public URL
3. Access the Keycloak admin console at `https://<your-railway-url>/auth`
4. Create realm `crime-intel`, client `crime-intel-api`, and your user roles
5. Keep the URL as `KEYCLOAK_URL`

> **Shortcut**: Set `DEV_AUTH_BYPASS=true` temporarily to test the deployment without Keycloak. Remember to switch to `false` for production.

---

## Step 2 — Catalyst Project Setup

```bash
# Install Catalyst CLI globally
npm install -g catalyst-cli

# Log in to your Zoho account
catalyst login

# Initialize Catalyst in the project root
cd /path/to/crime-analysier
catalyst init
# Select: your project > Functions + Client
```

This creates a `catalyst-config.json` and `.catalyst/` directory.

---

## Step 3 — Build & Push Docker Images

### 3.1 Set your Docker registry

```bash
export REGISTRY=docker.io/YOUR_DOCKERHUB_USERNAME
# Or for GitHub Container Registry:
# export REGISTRY=ghcr.io/YOUR_GITHUB_USERNAME
```

### 3.2 Build and push (using the helper script)

```bash
# Build API image
./scripts/catalyst-deploy.sh build-api

# Build ML sidecar (slim ~300MB — recommended first deploy)
./scripts/catalyst-deploy.sh build-ml

# Push both to registry
./scripts/catalyst-deploy.sh push-api
./scripts/catalyst-deploy.sh push-ml
```

> **Full ML image** (~3GB, includes PyTorch/sentence-transformers):
> ```bash
> ./scripts/catalyst-deploy.sh build-ml-full
> ```

### 3.3 Manual docker commands (alternative)

```bash
# From the project root
docker build -f apps/api/Dockerfile -t crime-analyser-api:latest .
docker build -f packages/ml-models/Dockerfile -t crime-analyser-ml:latest .

docker push YOUR_REGISTRY/crime-analyser-api:latest
docker push YOUR_REGISTRY/crime-analyser-ml:latest
```

---

## Step 4 — Deploy AppSail Services

### 4.1 Create API service

1. Catalyst Console → **AppSail** → **New Service**
2. Service name: `crime-analyser-api`
3. Runtime: **Custom Runtime → Docker Image**
4. Image URL: `docker.io/YOUR_USERNAME/crime-analyser-api:latest`
5. Port: `9000` ← Catalyst will inject `X_ZOHO_CATALYST_LISTEN_PORT=9000`
6. Click **Deploy**

### 4.2 Create ML sidecar service

1. Same steps as above
2. Service name: `crime-analyser-ml`
3. Image URL: `docker.io/YOUR_USERNAME/crime-analyser-ml:latest`
4. Port: `9000`

### 4.3 Set environment variables

For each service, go to **AppSail → Service → Environment Variables** and add:

**For `crime-analyser-api`:**
```
NODE_ENV=production
DATABASE_URL=postgresql://USER:PASS@HOST/crime_intel?sslmode=require
NEO4J_URI=bolt://YOUR_AURA_HOST:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=YOUR_AURA_PASSWORD
REDIS_URL=redis://YOUR_CATALYST_CACHE_HOST:PORT
KEYCLOAK_URL=https://YOUR_KEYCLOAK_URL
KEYCLOAK_REALM=crime-intel
KEYCLOAK_CLIENT_ID=crime-intel-api
KEYCLOAK_CLIENT_SECRET=YOUR_SECRET
JWT_SECRET=YOUR_STRONG_JWT_SECRET
CORS_ORIGIN=https://YOUR_FRONTEND_URL
ML_SIDECAR_URL=https://YOUR_ML_APPSAIL_URL
DEV_AUTH_BYPASS=false
```

**For `crime-analyser-ml`:**
```
DATABASE_URL=postgresql://USER:PASS@HOST/crime_intel?sslmode=require
NEO4J_URI=bolt://YOUR_AURA_HOST:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=YOUR_AURA_PASSWORD
OPENROUTER_API_KEY=YOUR_KEY
BHASHINI_API_KEY=YOUR_KEY
BHASHINI_ENDPOINT=https://bhashini.gov.in/api
```

> All placeholder values are documented in [`.env.catalyst.example`](.env.catalyst.example)

---

## Step 5 — Build & Deploy Frontend

### 5.1 Configure API URL

```bash
# Copy the template and fill in your API AppSail URL
cp apps/frontend/.env.production.example apps/frontend/.env.production

# Edit .env.production:
# VITE_API_URL=https://crime-analyser-api-XXXXX.development.catalystserverless.com/api/v1
```

### 5.2 Build the Vite SPA

```bash
./scripts/catalyst-deploy.sh build-frontend
# Output: apps/frontend/dist/public/
```

### 5.3 Upload to Catalyst Web Client Hosting

```bash
catalyst deploy --only client
```

Or manually via console:
1. Catalyst Console → **Web Hosting** → **Upload**
2. Upload the contents of `apps/frontend/dist/public/`

---

## Step 6 — Get Catalyst Redis Cache URL

1. Catalyst Console → **Cache** → **Enable Cache**
2. Note the Redis endpoint hostname + port
3. Add it as `REDIS_URL` in the API AppSail environment variables

---

## Step 7 — Promote to Production

Once development environment is verified:

1. Catalyst Console → **Environments** → **Deploy to Production**
2. Ensure all AppSail services have environment variables configured in **Production** too
3. Set up a **Custom Domain** if needed: Web Hosting → Domain Mapping

---

## Verification Checklist

```bash
# 1. API health check
curl https://YOUR_API_APPSAIL_URL/health
# Expected: {"status":"ok","timestamp":"..."}

# 2. ML sidecar health check
curl https://YOUR_ML_APPSAIL_URL/
# Expected: {"status":"ok","endpoints":[...]}

# 3. Frontend loads
open https://YOUR_FRONTEND_CATALYST_URL
```

- [ ] Frontend loads without errors
- [ ] API `/health` returns 200
- [ ] ML sidecar `/` returns 200
- [ ] Auth flow works (login with Keycloak)
- [ ] Crime query returns results from PostgreSQL
- [ ] Graph query returns Neo4j entity links
- [ ] Chat query returns ML sidecar response

---

## Troubleshooting

| Issue | Cause | Fix |
|---|---|---|
| AppSail instance killed immediately | App not listening on `X_ZOHO_CATALYST_LISTEN_PORT` | Ensure `CMD` uses `${X_ZOHO_CATALYST_LISTEN_PORT:-9000}` |
| `DATABASE_URL` validation fails at startup | Zod schema requires valid URL | Ensure `?sslmode=require` is appended for Neon |
| Redis connection fails | Wrong `REDIS_URL` | Get the URL from Catalyst Cache dashboard |
| CORS errors in browser | `CORS_ORIGIN` mismatch | Set `CORS_ORIGIN` to the exact frontend URL |
| ML image too large / slow cold start | PyTorch in image | Build with `requirements-prod.txt` (slim mode) |
| Keycloak unreachable | Railway app sleeping | Upgrade Railway plan or set `DEV_AUTH_BYPASS=true` for testing |

---

## File Reference

| File | Purpose |
|---|---|
| `apps/api/Dockerfile` | API Docker image definition |
| `apps/api/.dockerignore` | Files excluded from API image |
| `packages/ml-models/Dockerfile` | ML sidecar Docker image |
| `packages/ml-models/.dockerignore` | Files excluded from ML image |
| `requirements-prod.txt` | Slim Python deps (~300MB) |
| `requirements.txt` | Full Python deps with PyTorch (~3GB) |
| `.env.catalyst.example` | All Catalyst env var templates |
| `apps/frontend/.env.production.example` | Frontend API URL template |
| `scripts/catalyst-deploy.sh` | Build + push helper script |
