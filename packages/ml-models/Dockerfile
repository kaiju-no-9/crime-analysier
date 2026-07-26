# ─── ML Sidecar Dockerfile ─────────────────────────────────────────────────────
# Uses python:3.12-slim for a smaller base image.
# Requirements are split: requirements-prod.txt (default) or requirements.txt (full).
#
# To use the full heavy image (PyTorch, sentence-transformers, etc.):
#   docker build --build-arg REQUIREMENTS=requirements.txt ...
#
# Zoho Catalyst AppSail: app MUST listen on X_ZOHO_CATALYST_LISTEN_PORT (default 9000).
# ───────────────────────────────────────────────────────────────────────────────

FROM python:3.12-slim AS base

# Build arg to switch between slim and full requirements
ARG REQUIREMENTS=requirements-prod.txt

WORKDIR /app

# Install system deps needed by scipy / numpy / etc.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    gcc \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python requirements first (cached layer)
COPY ${REQUIREMENTS} ./requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy all ML model packages
COPY packages/ml-models ./packages/ml-models
COPY packages/etl ./packages/etl

WORKDIR /app/packages/ml-models

ENV PYTHONPATH=/app/packages/ml-models:/app/packages/etl
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Expose default port (Catalyst overrides at runtime via X_ZOHO_CATALYST_LISTEN_PORT)
EXPOSE 9000

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD curl -f http://localhost:${X_ZOHO_CATALYST_LISTEN_PORT:-9000}/ || exit 1

# Bridge Catalyst's port env var → uvicorn's --port
CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${X_ZOHO_CATALYST_LISTEN_PORT:-9000}"]
