import app from "./src/app.js";
import { env } from "./config/env.js";
import { connectRedis, disconnectRedis } from "./src/services/redis.js";

async function main() {
  await connectRedis();

  const server = app.listen(env.PORT, () => {
    console.log(`[API] Server running on http://localhost:${env.PORT}`);
    console.log(`[API] Environment: ${env.NODE_ENV}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n[API] ${signal} received — shutting down`);
    server.close(async () => {
      await disconnectRedis();
      process.exit(0);
    });
    // Force exit after 10s if graceful shutdown hangs
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("[API] Fatal startup error:", err);
  process.exit(1);
});
