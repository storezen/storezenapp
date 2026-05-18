import { db, storesTable } from "../db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";
import { eventBus, type EventType, type EventPayload } from "./eventBus";

const EVENT_MAP: Partial<Record<EventType, string>> = {
  order_created: "order.created",
  order_confirmed: "order.confirmed",
  order_status_updated: "order.updated",
  order_shipped: "order.shipped",
  order_delivered: "order.delivered",
  order_cancelled: "order.cancelled",
  order_returned: "order.returned",
};

async function getStoreWebhooks(storeId: string): Promise<any[]> {
  try {
    const [store] = await db
      .select({ deliverySettings: storesTable.deliverySettings })
      .from(storesTable)
      .where(eq(storesTable.id, storeId))
      .limit(1);
    const settings = (store?.deliverySettings as Record<string, unknown>) ?? {};
    return (settings.webhooks as any[]) ?? [];
  } catch {
    return [];
  }
}

async function dispatchWebhook(url: string, payload: Record<string, unknown>): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Storezen-Webhook/1.0" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return res.ok;
  } catch (err) {
    logger.warn({ err, url }, "Webhook dispatch failed");
    return false;
  }
}

const WEBHOOK_EVENTS: EventType[] = [
  "order_created",
  "order_confirmed",
  "order_shipped",
  "order_delivered",
  "order_cancelled",
  "order_status_updated",
];

export function initializeWebhookDispatcher(): void {
  for (const eventType of WEBHOOK_EVENTS) {
    eventBus.on(eventType, async (payload: EventPayload) => {
      const webhookEvent = EVENT_MAP[eventType];
      if (!webhookEvent) return;

      const webhooks = await getStoreWebhooks(payload.storeId);
      const matching = webhooks.filter(
        (w: any) => w.active !== false && w.events?.includes(webhookEvent),
      );

      if (matching.length === 0) return;

      const body = {
        event: webhookEvent,
        storeId: payload.storeId,
        orderId: payload.orderId,
        previousStatus: payload.previousStatus,
        newStatus: payload.newStatus,
        metadata: payload.metadata,
        timestamp: payload.timestamp,
      };

      const results = await Promise.allSettled(
        matching.map((w: any) => dispatchWebhook(w.url, body)),
      );

      const failures = results.filter((r) => r.status === "rejected" || (r.status === "fulfilled" && !r.value));
      if (failures.length > 0) {
        logger.warn(
          { storeId: payload.storeId, event: webhookEvent, failures: failures.length },
          "Webhook dispatch had failures",
        );
      }
    });
  }

  logger.info("[WebhookDispatcher] Initialized — listening for order events");
}
