import { and, eq, sql } from "drizzle-orm";
import { db, usageRecordsTable, subscriptionsTable, plansTable, productsTable } from "../db";
import { getUserSubscription } from "./billing.service";

/**
 * Get current usage for a metric in the current billing period
 */
export async function getUsage(userId: string, metric: string): Promise<number> {
  const sub = await getUserSubscription(userId);
  if (!sub) return 0;

  const periodStart = sub.subscription.currentPeriodStart ?? new Date(0);
  const periodEnd = sub.subscription.currentPeriodEnd ?? new Date();

  const [record] = await db
    .select({ value: usageRecordsTable.value })
    .from(usageRecordsTable)
    .where(
      and(
        eq(usageRecordsTable.userId, userId),
        eq(usageRecordsTable.metric, metric),
        eq(usageRecordsTable.periodStart, periodStart),
        eq(usageRecordsTable.periodEnd, periodEnd),
      ),
    )
    .limit(1);

  return record?.value ?? 0;
}

/**
 * Get usage across all metrics for current period (for frontend display)
 */
export async function getAllUsage(userId: string) {
  const sub = await getUserSubscription(userId);
  if (!sub) return {};

  const periodStart = sub.subscription.currentPeriodStart ?? new Date(0);
  const periodEnd = sub.subscription.currentPeriodEnd ?? new Date();

  const records = await db
    .select()
    .from(usageRecordsTable)
    .where(
      and(
        eq(usageRecordsTable.userId, userId),
        eq(usageRecordsTable.periodStart, periodStart),
        eq(usageRecordsTable.periodEnd, periodEnd),
      ),
    );

  const map: Record<string, number> = {};
  for (const r of records) {
    map[r.metric] = r.value;
  }
  return map;
}

/**
 * Check if user has capacity for a metric (returns { allowed, current, limit })
 */
export async function checkLimit(userId: string, metric: string): Promise<{ allowed: boolean; current: number; limit: number }> {
  const sub = await getUserSubscription(userId);
  if (!sub) return { allowed: false, current: 0, limit: 0 };

  const limits = (sub.plan.limits as Record<string, number>) ?? {};
  const limit = limits[metric] ?? 0;
  if (limit === -1) return { allowed: true, current: 0, limit: -1 };

  const current = await getUsage(userId, metric);
  return { allowed: current < limit, current, limit };
}

/**
 * Increment usage for a metric. Throws if limit exceeded.
 */
export async function incrementUsage(userId: string, metric: string, amount = 1): Promise<void> {
  const check = await checkLimit(userId, metric);
  if (!check.allowed) {
    throw new Error(`LIMIT_EXCEEDED:${metric}:${check.limit}`);
  }

  const sub = await getUserSubscription(userId);
  if (!sub) return;

  const periodStart = sub.subscription.currentPeriodStart ?? new Date(0);
  const periodEnd = sub.subscription.currentPeriodEnd ?? new Date();

  await db
    .insert(usageRecordsTable)
    .values({ userId, metric, value: amount, periodStart, periodEnd })
    .onConflictDoUpdate({
      target: [usageRecordsTable.userId, usageRecordsTable.metric, usageRecordsTable.periodStart, usageRecordsTable.periodEnd],
      set: { value: sql`${usageRecordsTable.value} + ${amount}`, updatedAt: new Date() },
    });
}

/**
 * Decrement usage (on delete/refund)
 */
export async function decrementUsage(userId: string, metric: string, amount = 1): Promise<void> {
  const sub = await getUserSubscription(userId);
  if (!sub) return;

  const periodStart = sub.subscription.currentPeriodStart ?? new Date(0);
  const periodEnd = sub.subscription.currentPeriodEnd ?? new Date();

  await db
    .update(usageRecordsTable)
    .set({ value: sql`greatest(${usageRecordsTable.value} - ${amount}, 0)`, updatedAt: new Date() })
    .where(
      and(
        eq(usageRecordsTable.userId, userId),
        eq(usageRecordsTable.metric, metric),
        eq(usageRecordsTable.periodStart, periodStart),
        eq(usageRecordsTable.periodEnd, periodEnd),
      ),
    );
}

// ---------- Enforcements for specific features ----------

export async function enforceProductLimit(storeId: string, userId: string): Promise<void> {
  const check = await checkLimit(userId, "products");
  if (!check.allowed) {
    throw new Error(`LIMIT_EXCEEDED:products:${check.limit}`);
  }
}

export async function enforceStoreLimit(userId: string): Promise<void> {
  const check = await checkLimit(userId, "stores");
  if (!check.allowed) {
    throw new Error(`LIMIT_EXCEEDED:stores:${check.limit}`);
  }
}
