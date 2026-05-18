import { redis } from "../lib/cache";

const BLACKLIST_PREFIX = "jwt:blacklist:";
const BLACKLIST_TTL = 7 * 24 * 60 * 60; // 7 days (match JWT expiry)

export async function blacklistToken(jti: string): Promise<void> {
  if (!redis || redis.status !== "ready") return;
  await redis.setex(`${BLACKLIST_PREFIX}${jti}`, BLACKLIST_TTL, "1");
}

export async function isTokenBlacklisted(jti: string): Promise<boolean> {
  if (!redis || redis.status !== "ready") return false;
  const exists = await redis.exists(`${BLACKLIST_PREFIX}${jti}`);
  return exists === 1;
}
