import path from "path";
import dotenv from "dotenv";
import { z } from "zod/v4";

// Load .env from current directory and monorepo root fallback
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

// Zoho Catalyst AppSail injects X_ZOHO_CATALYST_LISTEN_PORT at runtime.
// Bridge it into the PORT variable so Express listens on the correct port.
if (process.env.X_ZOHO_CATALYST_LISTEN_PORT && !process.env.PORT) {
  process.env.PORT = process.env.X_ZOHO_CATALYST_LISTEN_PORT;
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/crime_intel"),
  NEO4J_URI: z.string().default("bolt://localhost:7687"),
  NEO4J_USER: z.string().default("neo4j"),
  NEO4J_PASSWORD: z.string().default("password"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  JWT_SECRET: z.string().default("unused-keycloak-migrating"),
  JWT_EXPIRES_IN: z.string().default("1h"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  LLM_ENDPOINT: z.string().default("http://localhost:11434"),
  LLM_MODEL: z.string().default("llama3"),
  EMBEDDING_MODEL: z.string().default("all-MiniLM-L6-v2"),
  KEYCLOAK_URL: z.string().default("http://localhost:8180"),
  KEYCLOAK_REALM: z.string().default("crime-intel"),
  KEYCLOAK_CLIENT_ID: z.string().default("crime-intel-api"),
  KEYCLOAK_CLIENT_SECRET: z.string().default(""),
  KEYCLOAK_ADMIN_USER: z.string().default("admin"),
  KEYCLOAK_ADMIN_PASS: z.string().default("admin"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  // Python ML sidecar (FastAPI, default local port 8000)
  ML_SIDECAR_URL: z.string().default("http://127.0.0.1:8000"),
  // Set to "true" to skip Keycloak introspection in local dev (attaches synthetic admin user)
  DEV_AUTH_BYPASS: z.string().default("true"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
