import Redis from "ioredis";
import { env } from "../../config/env.js";

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
  lazyConnect: true,
});

redis.on("error", (err) => {
  console.error("[Redis] Connection error:", err.message);
});

redis.on("connect", () => {
  console.log("[Redis] Connected");
});

export async function connectRedis(): Promise<void> {
  try {
    await redis.connect();
    console.log("[Redis] Ready");
  } catch (err) {
    console.error("[Redis] Failed to connect at startup:", err);
    // Non-fatal: ioredis will retry on first command
  }
}

export async function disconnectRedis(): Promise<void> {
  await redis.quit();
  console.log("[Redis] Disconnected");
}

// Token blacklist — store until JWT expiry
export async function blacklistToken(jti: string, ttlSeconds: number): Promise<void> {
  if (ttlSeconds <= 0) return;
  await redis.setex(`bl:${jti}`, ttlSeconds, "1");
}

export async function isTokenBlacklisted(jti: string): Promise<boolean> {
  const result = await redis.get(`bl:${jti}`);
  return result === "1";
}

// Generic key-value cache
export async function cacheGet<T>(key: string): Promise<T | null> {
  const data = await redis.get(`cache:${key}`);
  if (!data) return null;
  try {
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
  await redis.setex(`cache:${key}`, ttlSeconds, JSON.stringify(value));
}

export async function cacheDel(key: string): Promise<void> {
  await redis.del(`cache:${key}`);
}
