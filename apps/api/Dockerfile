# ─── Stage 1: Build ────────────────────────────────────────────────────────────
FROM oven/bun:1.3.10-alpine AS builder

WORKDIR /app

# Copy root workspace manifests first (for layer caching)
COPY package.json bun.lock turbo.json ./

# Copy workspace packages needed by the API
COPY packages/db ./packages/db
COPY packages/api-client ./packages/api-client
COPY packages/typescript-config ./packages/typescript-config

# Copy the API app
COPY apps/api ./apps/api

# Install all dependencies (honoring workspace links).
# NOTE: --frozen-lockfile is omitted here because bun.lock spans the full
# monorepo but we only copy a subset of packages, which causes a checksum
# mismatch. --ignore-scripts is safe for Docker (no postinstall side-effects).
RUN bun install --ignore-scripts

# ─── Stage 2: Runtime ──────────────────────────────────────────────────────────
FROM oven/bun:1.3.10-alpine AS runtime

WORKDIR /app

# Copy installed deps + source from builder
COPY --from=builder /app .

# Zoho Catalyst injects X_ZOHO_CATALYST_LISTEN_PORT at runtime.
# The API reads process.env.PORT in config/env.ts — we bridge them here.
ENV NODE_ENV=production

# Expose the default Catalyst port (actual port injected at runtime)
EXPOSE 9000

# Health check — Catalyst AppSail pings / or /health
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:${X_ZOHO_CATALYST_LISTEN_PORT:-9000}/health || exit 1

# Entry point: bridge Catalyst's listen port env var to our PORT var
CMD ["sh", "-c", "PORT=${X_ZOHO_CATALYST_LISTEN_PORT:-9000} bun apps/api/index.ts"]
