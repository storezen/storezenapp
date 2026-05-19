import { and, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db, pool } from "../db";
import { analyticsEventsTable, ordersTable, productsTable, storeAnalyticsDailyTable } from "../db/schema";
import { redis } from "../lib/cache";
import { logger } from "../lib/logger";

export type AnalyticsEventType = "page_view" | "product_view" | "add_to_cart" | "begin_checkout" | "purchase";

export interface TrackEventInput {
  storeId: string;
  sessionId: string;
  eventType: AnalyticsEventType;
  productId?: string;
  orderId?: string;
  url?: string;
  referrer?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

// ── Event ingestion ──────────────────────────────────────────

/** Buffer event to Redis list for async batch insert. Falls back to direct PG insert. */
export async function trackEvent(input: TrackEventInput): Promise<void> {
  const payload = JSON.stringify(input);
  if (redis?.status === "ready") {
    await redis.rpush("analytics:queue", payload).catch((err) => logger.error({ err }, "Analytics enqueue failed"));
    return;
  }
  await insertEvents([input]).catch((err) =>
    logger.error({ err, input }, "analytics direct-insert failed"),
  );
}

/** Bulk-insert many events into PG. */
export async function insertEvents(events: TrackEventInput[]): Promise<void> {
  if (events.length === 0) return;
  try {
    const valueRows = events.map((_, i) => {
      const base = i * 9;
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`;
    });
    const params = events.flatMap((e) => [
      e.storeId,
      e.eventType,
      e.sessionId,
      e.productId ?? null,
      e.orderId ?? null,
      e.url ?? null,
      e.referrer ?? null,
      e.userAgent ?? null,
      e.metadata ? JSON.stringify(e.metadata) : null,
    ]);

    await pool.query(
      `INSERT INTO "analytics_events" ("store_id", "event_type", "session_id", "product_id", "order_id", "url", "referrer", "user_agent", "metadata") VALUES ${valueRows.join(", ")}`,
      params,
    );
  } catch (err) {
    logger.error({ err, count: events.length }, "analytics batch-insert failed");
  }
}

/** Drain Redis queue and batch-insert to PG. Call on interval. */
export async function drainEventQueue(): Promise<number> {
  if (redis?.status !== "ready") return 0;
  let inserted = 0;
  try {
    while (true) {
      const raw = await redis.lpop("analytics:queue", 50);
      if (!raw || raw.length === 0) break;
      const events = raw.map((s: string) => JSON.parse(s) as TrackEventInput);
      await insertEvents(events);
      inserted += events.length;
    }
  } catch (err) {
    logger.error({ err }, "drainEventQueue error");
  }
  return inserted;
}

// ── Daily rollup ──────────────────────────────────────────────

/** Upsert today's rollup row for a store from raw events. */
export async function rollupDaily(storeId: string): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date();
  dayEnd.setHours(23, 59, 59, 999);

  try {
    const events = await db
      .select({
        eventType: analyticsEventsTable.eventType,
        sessionId: analyticsEventsTable.sessionId,
        count: sql<number>`count(*)::int`,
      })
      .from(analyticsEventsTable)
      .where(
        and(
          eq(analyticsEventsTable.storeId, storeId),
          gte(analyticsEventsTable.createdAt, dayStart),
          lte(analyticsEventsTable.createdAt, dayEnd),
        ),
      )
      .groupBy(analyticsEventsTable.eventType, analyticsEventsTable.sessionId);

    const sessions = new Set<string>();
    let productViews = 0;
    let addToCarts = 0;
    let checkouts = 0;
    for (const e of events) {
      if (!e.sessionId) continue;
      if (e.eventType === "page_view") sessions.add(e.sessionId);
      if (e.eventType === "product_view") { sessions.add(e.sessionId); productViews += e.count; }
      if (e.eventType === "add_to_cart") { sessions.add(e.sessionId); addToCarts += e.count; }
      if (e.eventType === "begin_checkout") { sessions.add(e.sessionId); checkouts += e.count; }
    }

    const orders = await db
      .select({ count: count() })
      .from(ordersTable)
      .where(
        and(eq(ordersTable.storeId, storeId), gte(ordersTable.createdAt, dayStart), lte(ordersTable.createdAt, dayEnd)),
      );

    const revenue = await db
      .select({ total: sql<string>`coalesce(sum(${ordersTable.total}::numeric),0)::text` })
      .from(ordersTable)
      .where(
        and(eq(ordersTable.storeId, storeId), gte(ordersTable.createdAt, dayStart), lte(ordersTable.createdAt, dayEnd)),
      );

    const ordersCount = orders[0]?.count ?? 0;
    const revenueVal = Number(revenue[0]?.total ?? 0);

    await pool.query(
      `INSERT INTO "store_analytics_daily" ("store_id", "day", "sessions", "product_views", "add_to_carts", "checkouts", "orders_placed", "revenue") VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT ("store_id", "day") DO UPDATE SET "sessions" = "store_analytics_daily"."sessions" + EXCLUDED."sessions", "product_views" = "store_analytics_daily"."product_views" + EXCLUDED."product_views", "add_to_carts" = "store_analytics_daily"."add_to_carts" + EXCLUDED."add_to_carts", "checkouts" = "store_analytics_daily"."checkouts" + EXCLUDED."checkouts", "orders_placed" = "store_analytics_daily"."orders_placed" + EXCLUDED."orders_placed", "revenue" = ("store_analytics_daily"."revenue"::numeric + EXCLUDED."revenue"::numeric)::text, "updated_at" = NOW()`,
      [storeId, today, sessions.size, productViews, addToCarts, checkouts, ordersCount, String(revenueVal)],
    );
  } catch (err) {
    logger.error({ err, storeId }, "daily rollup failed");
  }
}

// ── Funnel analysis ──────────────────────────────────────────

const FUNNEL_STEPS: AnalyticsEventType[] = ["page_view", "product_view", "add_to_cart", "begin_checkout", "purchase"];

interface FunnelStep {
  step: string;
  count: number;
  dropoff: number;
  conversion: number;
}

/** Build funnel from raw events for a store in the last N hours. */
export async function getFunnel(storeId: string, hours = 24): Promise<FunnelStep[]> {
  const since = new Date(Date.now() - hours * 3600000);
  const rows = await db
    .select({
      eventType: analyticsEventsTable.eventType,
      count: sql<number>`count(distinct session_id)::int`,
    })
    .from(analyticsEventsTable)
    .where(and(eq(analyticsEventsTable.storeId, storeId), gte(analyticsEventsTable.createdAt, since), inArray(analyticsEventsTable.eventType, FUNNEL_STEPS)))
    .groupBy(analyticsEventsTable.eventType);

  const counts = new Map(rows.map((r) => [r.eventType as AnalyticsEventType, r.count]));
  const top = counts.get("page_view") ?? 1;
  const steps: FunnelStep[] = [];
  for (const step of FUNNEL_STEPS) {
    const c = counts.get(step) ?? 0;
    steps.push({
      step,
      count: c,
      dropoff: steps.length > 0 ? ((steps[steps.length - 1].count - c) / steps[steps.length - 1].count) * 100 : 0,
      conversion: (c / top) * 100,
    });
  }
  return steps;
}

// ── Product analytics ────────────────────────────────────────

interface ProductAnalytics {
  id: string;
  name: string;
  views: number;
  carts: number;
  purchases: number;
}

/** Best-selling products by view/cart/purchase counts. */
export async function getProductAnalytics(storeId: string, hours = 168): Promise<ProductAnalytics[]> {
  const since = new Date(Date.now() - hours * 3600000);
  const events = await db
    .select({
      productId: analyticsEventsTable.productId,
      eventType: analyticsEventsTable.eventType,
      count: sql<number>`count(*)::int`,
    })
    .from(analyticsEventsTable)
    .where(
      and(
        eq(analyticsEventsTable.storeId, storeId),
        gte(analyticsEventsTable.createdAt, since),
        sql`${analyticsEventsTable.productId} is not null`,
      ),
    )
    .groupBy(analyticsEventsTable.productId, analyticsEventsTable.eventType)
    .orderBy(sql`count(*) desc`);

  const productsMap = new Map<string, ProductAnalytics>();
  for (const e of events) {
    if (!e.productId) continue;
    let p = productsMap.get(e.productId);
    if (!p) {
      p = { id: e.productId, name: "Unknown", views: 0, carts: 0, purchases: 0 };
      productsMap.set(e.productId, p);
    }
    if (e.eventType === "product_view") p.views = e.count;
    if (e.eventType === "add_to_cart") p.carts = e.count;
    if (e.eventType === "purchase") p.purchases = e.count;
  }

  if (productsMap.size === 0) return [];

  const productIds = [...productsMap.keys()];
  const products = await db
    .select({ id: productsTable.id, name: productsTable.name })
    .from(productsTable)
    .where(inArray(productsTable.id, productIds));

  for (const p of products) {
    const existing = productsMap.get(p.id);
    if (existing) existing.name = p.name;
  }

  return [...productsMap.values()]
    .sort((a, b) => b.views - a.views || b.carts - a.carts)
    .slice(0, 20);
}

// ── Live visitors ────────────────────────────────────────────

interface LiveVisitors {
  total: number;
  products: Record<string, number>;
}

/** Get unique active sessions in last 5 min. */
export async function getLiveVisitors(storeId: string): Promise<LiveVisitors> {
  const since = new Date(Date.now() - 300000);
  const rows = await db
    .select({
      sessionId: analyticsEventsTable.sessionId,
      productId: analyticsEventsTable.productId,
    })
    .from(analyticsEventsTable)
    .where(and(eq(analyticsEventsTable.storeId, storeId), gte(analyticsEventsTable.createdAt, since)))
    .orderBy(desc(analyticsEventsTable.createdAt));

  const seen = new Set<string>();
  const products: Record<string, number> = {};
  for (const r of rows) {
    if (!r.sessionId) continue;
    if (!seen.has(r.sessionId)) {
      seen.add(r.sessionId);
      if (r.productId) products[r.productId] = (products[r.productId] || 0) + 1;
    }
  }
  return { total: seen.size, products };
}
