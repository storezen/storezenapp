import { Router, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { storesTable } from "../db/schema";
import { trackEvent, type AnalyticsEventType } from "../services/analytics.service";
import { getFunnel, getProductAnalytics, getLiveVisitors } from "../services/analytics.service";
import { logger } from "../lib/logger";

/** Resolve storeId from authenticated user. */
async function resolveStoreId(req: Request): Promise<string | null> {
  if (req.tenant?.storeId) return req.tenant.storeId;
  if (req.user?.id) {
    const store = await db.query.storesTable.findFirst({ where: eq(storesTable.userId, req.user.id), columns: { id: true } });
    if (store) return store.id;
  }
  return null;
}

// ── Public routes (no auth) ──
export const publicEventsRouter = Router();

const VALID_EVENTS = new Set(["page_view", "product_view", "add_to_cart", "begin_checkout", "purchase"]);

publicEventsRouter.post("/batch", async (req: Request, res: Response): Promise<void> => {
  try {
    const { events } = req.body;
    if (!Array.isArray(events) || events.length === 0) {
      res.status(400).json({ error: "events array required" });
      return;
    }
    if (events.length > 100) {
      res.status(400).json({ error: "max 100 events per batch" });
      return;
    }
    const ua = (req.headers["user-agent"] || "").slice(0, 500);
    for (const ev of events) {
      if (!ev.storeId || !ev.sessionId || !VALID_EVENTS.has(ev.eventType)) continue;
      trackEvent({
        storeId: ev.storeId,
        sessionId: ev.sessionId.slice(0, 100),
        eventType: ev.eventType,
        productId: ev.productId,
        orderId: ev.orderId,
        url: typeof ev.url === "string" ? ev.url.slice(0, 1000) : undefined,
        referrer: ev.referrer?.slice(0, 500) || (req.headers["referer"] as string)?.slice(0, 500) || undefined,
        userAgent: ua,
        metadata: ev.metadata || undefined,
      });
    }
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "POST /events/batch error");
    res.status(500).json({ error: "Failed to track events" });
  }
});

publicEventsRouter.post("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const { storeId, sessionId, eventType, productId, orderId, metadata } = req.body;
    if (!storeId || !sessionId || !eventType) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    if (!VALID_EVENTS.has(eventType)) {
      res.status(400).json({ error: "Invalid event type" });
      return;
    }
    trackEvent({
      storeId,
      sessionId: sessionId.slice(0, 100),
      eventType: eventType as AnalyticsEventType,
      productId,
      orderId,
      userAgent: (req.headers["user-agent"] || "").slice(0, 500),
      metadata,
    });
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "POST /events error");
    res.status(500).json({ error: "Failed to track event" });
  }
});

// ── Authenticated routes ──
const router = Router();

router.get("/funnel", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = await resolveStoreId(req);
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const hours = Math.min(168, Math.max(1, parseInt(req.query.hours as string) || 24));
    const funnel = await getFunnel(storeId, hours);
    res.json({ funnel, hours });
  } catch (err) {
    logger.error({ err }, "GET /events/funnel error");
    res.status(500).json({ error: "Failed to get funnel" });
  }
});

router.get("/products", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = await resolveStoreId(req);
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const hours = Math.min(8760, Math.max(1, parseInt(req.query.hours as string) || 168));
    const products = await getProductAnalytics(storeId, hours);
    res.json({ products, hours });
  } catch (err) {
    logger.error({ err }, "GET /events/products error");
    res.status(500).json({ error: "Failed to get product analytics" });
  }
});

router.get("/live", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = await resolveStoreId(req);
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const visitors = await getLiveVisitors(storeId);
    res.json(visitors);
  } catch (err) {
    logger.error({ err }, "GET /events/live error");
    res.status(500).json({ error: "Failed to get live visitors" });
  }
});

export default router;
