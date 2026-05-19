import { redis } from "../lib/cache";
import { logger } from "../lib/logger";

const PREFIX = "bf:";
const WINDOW_MS = 15 * 60 * 1000; // 15 min
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 60 * 1000; // 30 min lockout after max attempts

export async function recordFailedAttempt(key: string): Promise<{ blocked: boolean; remaining: number }> {
  if (!redis || redis.status !== "ready") {
    return { blocked: false, remaining: MAX_ATTEMPTS };
  }

  try {
    const redisKey = `${PREFIX}${key}`;
    const multi = redis.multi();
    multi.incr(redisKey);
    multi.pexpire(redisKey, WINDOW_MS);
    const results = await multi.exec();
    const attempts = (results?.[0]?.[1] as number) ?? 1;

    if (attempts >= MAX_ATTEMPTS) {
      // Lock the key for lockout duration (overrides window expiry if shorter)
      await redis.expire(redisKey, Math.ceil(LOCKOUT_MS / 1000));
      logger.warn({ key, attempts }, "Brute force lockout triggered");
      return { blocked: true, remaining: 0 };
    }

    return { blocked: false, remaining: MAX_ATTEMPTS - attempts };
  } catch (err) {
    logger.error({ err, key }, "Brute force check error");
    return { blocked: false, remaining: MAX_ATTEMPTS };
  }
}

export async function isBlocked(key: string): Promise<boolean> {
  if (!redis || redis.status !== "ready") return false;
  try {
    const attempts = await redis.get(`${PREFIX}${key}`);
    return attempts !== null && parseInt(attempts, 10) >= MAX_ATTEMPTS;
  } catch {
    return false;
  }
}

export async function clearAttempts(key: string): Promise<void> {
  if (!redis || redis.status !== "ready") return;
  await redis.del(`${PREFIX}${key}`).catch((err) => logger.error({ err, key }, "Failed to clear brute force attempts"));
}
