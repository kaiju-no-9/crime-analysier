#!/usr/bin/env bash
# ─── Zoho Catalyst Deployment Helper Script ─────────────────────────────────────
# Usage:
#   ./scripts/catalyst-deploy.sh [command]
#
# Commands:
#   build-api      Build the API Docker image
#   build-ml       Build the ML sidecar Docker image (slim)
#   build-ml-full  Build the ML sidecar Docker image (full, ~3GB)
#   push-api       Push API image to Docker registry
#   push-ml        Push ML image to Docker registry
#   build-frontend Build the Vite SPA (outputs to apps/frontend/dist/public)
#   all            Build + push both images + build frontend
#   help           Show this help
#
# Set these variables before running:
#   export REGISTRY=docker.io/YOUR_DOCKERHUB_USERNAME
#   export API_TAG=crime-analyser-api:latest
#   export ML_TAG=crime-analyser-ml:latest
# ────────────────────────────────────────────────────────────────────────────────

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

# ─── Config — override via env vars ─────────────────────────────────────────────
REGISTRY="${REGISTRY:-docker.io/YOUR_DOCKERHUB_USERNAME}"
API_TAG="${API_TAG:-crime-analyser-api:latest}"
ML_TAG="${ML_TAG:-crime-analyser-ml:latest}"
ML_FULL_TAG="${ML_FULL_TAG:-crime-analyser-ml-full:latest}"

# ─── Colour helpers ──────────────────────────────────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Colour

log()   { echo -e "${GREEN}[deploy]${NC} $*"; }
warn()  { echo -e "${YELLOW}[warn]${NC} $*"; }
error() { echo -e "${RED}[error]${NC} $*" >&2; exit 1; }

# ─── Functions ───────────────────────────────────────────────────────────────────

build_api() {
  log "Building API Docker image: ${API_TAG}"
  cd "${PROJECT_ROOT}"
  docker build \
    -f apps/api/Dockerfile \
    -t "${API_TAG}" \
    --label "build.date=$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    .
  log "API image built successfully ✓"
}

build_ml() {
  local req="${1:-requirements-prod.txt}"
  local tag="${2:-${ML_TAG}}"
  log "Building ML sidecar image: ${tag} (requirements: ${req})"
  cd "${PROJECT_ROOT}"
  docker build \
    -f packages/ml-models/Dockerfile \
    --build-arg REQUIREMENTS="${req}" \
    -t "${tag}" \
    --label "build.date=$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    .
  log "ML image built successfully ✓"
}

push_image() {
  local tag="$1"
  local remote="${REGISTRY}/${tag}"
  log "Tagging ${tag} → ${remote}"
  docker tag "${tag}" "${remote}"
  log "Pushing ${remote}..."
  docker push "${remote}"
  log "Pushed ✓"
  echo ""
  echo "  Registry URL: ${remote}"
  echo "  Use this URL in Catalyst Console → AppSail → Custom Runtime (Docker)"
}

build_frontend() {
  log "Building frontend SPA..."
  cd "${PROJECT_ROOT}"

  # Require .env.production to exist
  if [[ ! -f "apps/frontend/.env.production" ]]; then
    warn ".env.production not found. Copying from example..."
    cp apps/frontend/.env.production.example apps/frontend/.env.production
    warn "Edit apps/frontend/.env.production with your API URL before continuing."
    exit 1
  fi

  bun run --filter=@workspace/cacip build
  log "Frontend built → apps/frontend/dist/public/ ✓"
  echo ""
  echo "  Next step: Upload apps/frontend/dist/public/ to Catalyst Web Client Hosting"
  echo "  Or run:  catalyst deploy --only client"
}

# ─── Main ────────────────────────────────────────────────────────────────────────

COMMAND="${1:-help}"

case "${COMMAND}" in
  build-api)
    build_api
    ;;
  build-ml)
    build_ml "requirements-prod.txt" "${ML_TAG}"
    ;;
  build-ml-full)
    warn "Building FULL ML image (~3GB — includes PyTorch, sentence-transformers, etc.)"
    build_ml "requirements.txt" "${ML_FULL_TAG}"
    ;;
  push-api)
    push_image "${API_TAG}"
    ;;
  push-ml)
    push_image "${ML_TAG}"
    ;;
  build-frontend)
    build_frontend
    ;;
  all)
    build_api
    build_ml "requirements-prod.txt" "${ML_TAG}"
    push_image "${API_TAG}"
    push_image "${ML_TAG}"
    build_frontend
    log "All build steps complete ✓"
    ;;
  help|*)
    grep -E '^#.*Usage|^#.*Commands|^#.*Set these' "${BASH_SOURCE[0]}" | sed 's/^# //'
    ;;
esac
