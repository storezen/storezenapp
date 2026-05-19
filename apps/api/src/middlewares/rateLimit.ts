import rateLimit from "express-rate-limit";
import Redis from "ioredis";
import { logger } from "../lib/logger";

interface Store {
  init?: (options: unknown) => void;
  increment(key: string): Promise<{ totalHits: number; resetTime: Date | undefined }>;
  decrement(key: string): Promise<void>;
  resetKey(key: string): Promise<void>;
}

function createRedisStore(): Store | undefined {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return undefined;

  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
    enableOfflineQueue: false,
    connectTimeout: 2000,
    retryStrategy: () => null,
  });
  client.connect().catch((err) => logger.error({ err }, "Rate-limit Redis connect failed"));

  const windowMs = 15 * 60 * 1000;

  return {
    init: () => {},
    increment: async (key: string) => {
      try {
        const now = Date.now();
        const resetTime = new Date(now + windowMs);
        const multi = client.multi();
        multi.incr(key);
        multi.pexpire(key, windowMs);
        const results = await multi.exec();
        const totalHits = (results?.[0]?.[1] as number) ?? 1;
        return { totalHits, resetTime };
      } catch {
        return { totalHits: 0, resetTime: new Date(Date.now() + 60000) };
      }
    },
    decrement: async (key: string) => {
      try { await client.decr(key); } catch {}
    },
    resetKey: async (key: string) => {
      try { await client.del(key); } catch {}
    },
  };
}

const store = createRedisStore();
const extraOpts = store ? { store } : {};

// General API rate limit
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: "Too many requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
  ...extraOpts,
});

// Stricter limit for auth routes (login/register)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: "Too many authentication attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
  ...extraOpts,
});

// Very strict limit for payment endpoints
export const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Payment request limit exceeded" },
  standardHeaders: true,
  legacyHeaders: false,
  ...extraOpts,
});

// Upload limit
export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: "Upload limit exceeded" },
  standardHeaders: true,
  legacyHeaders: false,
  ...extraOpts,
});

// Order placement limit (public endpoint)
export const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: "Too many order requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
  ...extraOpts,
});