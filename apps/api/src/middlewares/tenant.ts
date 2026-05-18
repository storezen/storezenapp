import { type NextFunction, type Request, type Response } from "express";
import { and, eq } from "drizzle-orm";
import { db, storesTable } from "../db";
import { logger } from "../lib/logger";
import { getCached, setCache, CACHE_TTL } from "../lib/cache";

export interface TenantContext {
  storeId: string;
  storeSlug: string;
  storeDomain: string | null;
}

declare global {
  namespace Express {
    interface Request {
      tenant?: TenantContext;
    }
  }
}

/**
 * Tenant Resolution Middleware
 * Resolves store from:
 * 1. Subdomain (storeSlug.storezen.com) [primary]
 * 2. x-store-slug header [authenticated API fallback]
 */
export async function resolveTenant(req: Request, res: Response, next: NextFunction) {
  try {
    const host = req.headers.host;
    if (host) {
      const subdomain = extractSubdomain(host);
      if (subdomain && subdomain !== "www" && subdomain !== "api") {
        const store = await findStoreBySlug(subdomain);
        if (store) {
          req.tenant = {
            storeId: store.id,
            storeSlug: store.slug,
            storeDomain: null,
          };
          return next();
        }
      }
    }

    // Only allow x-store-slug header on authenticated requests
    const storeSlugHeader = req.headers["x-store-slug"];
    if (storeSlugHeader && typeof storeSlugHeader === "string" && req.user) {
      const store = await findStoreBySlug(storeSlugHeader);
      if (store) {
        req.tenant = {
          storeId: store.id,
          storeSlug: store.slug,
          storeDomain: null,
        };
        return next();
      }
    }

    return res.status(404).json({
      error: "STORE_NOT_FOUND",
      message: "Store not found for the requested domain or identifier",
    });
  } catch (error) {
    logger.error({ err: error }, "Tenant resolution error");
    return res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to resolve tenant" });
  }
}

function extractSubdomain(host: string): string | null {
  const hostname = host.split(":")[0];
  const parts = hostname.split(".");

  // For .onrender.com, .render.com, etc.
  if (parts.length >= 3) {
    return parts[0];
  }

  // For localhost
  if (hostname === "localhost") {
    return null;
  }

  // For custom domains with TLD
  if (parts.length >= 2) {
    return parts[0];
  }

  return null;
}

async function findStoreBySlug(slug: string) {
  const cacheKey = `store:slug:${slug}`;
  const cached = await getCached<{ id: string; slug: string }>(cacheKey);
  if (cached) return cached;
  const [store] = await db
    .select({ id: storesTable.id, slug: storesTable.slug })
    .from(storesTable)
    .where(and(eq(storesTable.slug, slug), eq(storesTable.isActive, true)))
    .limit(1);
  if (store) {
    await setCache(cacheKey, { id: store.id, slug: store.slug }, CACHE_TTL.stores);
  }
  return store || null;
}

async function findStoreById(storeId: string) {
  const [store] = await db
    .select()
    .from(storesTable)
    .where(and(eq(storesTable.id, storeId), eq(storesTable.isActive, true)))
    .limit(1);
  return store || null;
}
