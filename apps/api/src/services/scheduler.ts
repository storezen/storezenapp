import cron from "node-cron";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { sendDailyReport } from "@storepk/whatsapp";
import { db, ordersTable, productsTable, storesTable } from "../db";
import { logger } from "../lib/logger";
import { processAbandonedCartReminders, processEscalationReminders, processExpiredCartSessions } from "./abandoned-cart.service";
import { syncAllShipmentStatuses } from "./shipping/shipment-sync";

type JobFn = () => Promise<void>;

function safeJob(fn: JobFn, name: string): () => void {
  return () => {
    fn().catch((err) => {
      logger.error({ err, job: name }, `Cron job "${name}" failed`);
    });
  };
}

async function sendDailyReports() {
  const stores = await db
    .select()
    .from(storesTable)
    .where(and(eq(storesTable.isActive, true), sql`${storesTable.whatsappInstance} is not null`, sql`${storesTable.whatsappApiKey} is not null`));

  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  for (const store of stores) {
    try {
      const [stats] = await db
        .select({
          orders: sql<number>`count(*)::int`,
          delivered: sql<number>`count(*) filter (where ${ordersTable.orderStatus} = 'delivered')::int`,
          revenue: sql<string>`coalesce(sum(${ordersTable.total}), 0)::text`,
        })
        .from(ordersTable)
        .where(and(eq(ordersTable.storeId, store.id), gte(ordersTable.createdAt, start), lte(ordersTable.createdAt, end)));

      if (!store.whatsappNumber) continue;

      await sendDailyReport(
        {
          date: now.toISOString().slice(0, 10),
          orders: stats?.orders ?? 0,
          delivered: stats?.delivered ?? 0,
          revenue: Number(stats?.revenue ?? 0),
        },
        {
          id: store.id,
          name: store.name,
          ownerPhone: store.whatsappNumber ?? undefined,
          whatsappInstanceId: store.whatsappInstance ?? undefined,
          whatsappToken: store.whatsappApiKey ?? undefined,
        },
      );
    } catch (err) {
      logger.error({ err, storeId: store.id }, "Daily report failed for store");
    }
  }
}

async function syncShipmentStatuses() {
  await syncAllShipmentStatuses();
}

async function publishScheduledProducts() {
  const now = new Date();
  await db
    .update(productsTable)
    .set({ isActive: true })
    .where(
      and(
        sql`${productsTable.publishAt} is not null`,
        lte(productsTable.publishAt, now),
        eq(productsTable.isActive, false),
      ),
    );
}

export function startScheduler() {
  cron.schedule("0 21 * * *", safeJob(sendDailyReports, "sendDailyReports"));
  cron.schedule("*/30 * * * *", safeJob(syncShipmentStatuses, "syncShipmentStatuses"));
  cron.schedule("15 */2 * * *", safeJob(processAbandonedCartReminders, "processAbandonedCartReminders"));
  cron.schedule("45 */2 * * *", safeJob(processEscalationReminders, "processEscalationReminders")); // 30min after initial
  cron.schedule("*/5 * * * *", safeJob(publishScheduledProducts, "publishScheduledProducts"));
  cron.schedule("*/15 * * * *", safeJob(processExpiredCartSessions, "processExpiredCartSessions")); // Redis TTL scanner

  logger.info("Scheduler started");
}
