// src/lib/redis.ts
import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
};

function createRedisClient() {
  if (!process.env.REDIS_URL) {
    console.warn("REDIS_URL not set — distributed locking disabled");
    return null;
  }
  const client = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });
  client.on("error", (err) => {
    console.error("[Redis] Connection error:", err.message);
  });
  return client;
}

export const redis = globalForRedis.redis ?? createRedisClient();
if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis ?? undefined;
}

// ── Distributed lock (Redlock-lite) ──────────────────────────────────────────
const LOCK_TTL_MS = 5_000; // 5 s max hold

export async function acquireLock(key: string): Promise<string | null> {
  if (!redis) return "no-redis"; // graceful degradation
  const token = crypto.randomUUID();
  const result = await redis.set(
    `lock:${key}`,
    token,
    "PX",
    LOCK_TTL_MS,
    "NX"
  );
  return result === "OK" ? token : null;
}

export async function releaseLock(key: string, token: string): Promise<void> {
  if (!redis || token === "no-redis") return;
  // Atomic check-and-delete via Lua
  const script = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;
  await redis.eval(script, 1, `lock:${key}`, token);
}

// ── Idempotency helpers ───────────────────────────────────────────────────────
export async function getIdempotencyRecord(
  key: string
): Promise<{ statusCode: number; body: unknown } | null> {
  if (!redis) return null;
  const raw = await redis.get(`idempotency:${key}`);
  if (!raw) return null;
  return JSON.parse(raw);
}

export async function setIdempotencyRecord(
  key: string,
  statusCode: number,
  body: unknown,
  ttlSeconds = 86_400 // 24 h
): Promise<void> {
  if (!redis) return;
  await redis.setex(
    `idempotency:${key}`,
    ttlSeconds,
    JSON.stringify({ statusCode, body })
  );
}
