import { randomUUID } from "node:crypto";
import { sendAbandonedCartReminder } from "@storepk/whatsapp";
import { insertAbandonedCart, listDueForReminder, listDueForEscalation, markRecoveredByPhone, markReminderSent } from "../repositories/abandoned-carts.repository";
import { findStoreById } from "../repositories/stores.repository";
import { redis } from "../lib/cache";
import { logger } from "../lib/logger";

type CartItem = { product_id: string; name: string; price: number; qty: number; variantId?: string };

const CART_TTL = 30 * 60; // 30 min Redis TTL

export async function setCartSession(storeId: string, sessionId: string, data: { items: CartItem[]; customerName?: string; customerPhone?: string; customerEmail?: string }) {
  if (!redis || redis.status !== "ready") return;
  const key = `cart:session:${storeId}:${sessionId}`;
  await redis.setex(key, CART_TTL, JSON.stringify(data));
}

export async function recordAbandonedSnapshot(input: {
  storeId: string;
  items: CartItem[];
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
}) {
  if (input.items.length === 0) return null;
  return insertAbandonedCart({
    id: randomUUID(),
    storeId: input.storeId,
    items: input.items,
    customerName: input.customerName ?? null,
    customerPhone: input.customerPhone ?? null,
    customerEmail: input.customerEmail ?? null,
    recovered: false,
    source: "web",
  });
}

export function summarizeItems(items: CartItem[]) {
  return items
    .slice(0, 4)
    .map((i) => `${i.name} x${i.qty}`)
    .join(", ");
}

/** Process first-time abandoned cart reminders via WhatsApp. */
export async function processAbandonedCartReminders() {
  const due = await listDueForReminder({ olderThanMinutes: 90, limit: 25 });
  for (const row of due) {
    const phone = row.customerPhone?.trim();
    if (!phone) continue;
    const store = await findStoreById(row.storeId);
    if (!store?.whatsappInstance || !store.whatsappApiKey) {
      await markReminderSent(row.id, "whatsapp");
      continue;
    }
    const items = (row.items as CartItem[]) ?? [];
    const summary = summarizeItems(items);
    try {
      await sendAbandonedCartReminder(
        {
          id: row.id,
          customerName: row.customerName ?? undefined,
          customerPhone: phone,
          summary: summary || "Items in cart",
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
      logger.error({ err, cartId: row.id }, "Failed to send abandoned cart WhatsApp");
    }
    await markReminderSent(row.id, "whatsapp");
  }
}

/** Process escalation reminders (WhatsApp → email). Runs after initial reminders. */
export async function processEscalationReminders() {
  const due = await listDueForEscalation({ olderThanMinutes: 120, maxReminders: 3, limit: 25 });
  for (const row of due) {
    const store = await findStoreById(row.storeId);
    if (!store) continue;

    const items = (row.items as CartItem[]) ?? [];
    const summary = summarizeItems(items);
    const reminderNum = (row.reminderCount ?? 0) + 1;

    // Escalation: WhatsApp on 1st & 2nd, email on 3rd
    if (reminderNum <= 2) {
      const phone = row.customerPhone?.trim();
      if (phone && store.whatsappInstance && store.whatsappApiKey) {
        try {
          await sendAbandonedCartReminder(
            { id: row.id, customerName: row.customerName ?? undefined, customerPhone: phone, summary: summary || "Items in cart" },
            { id: store.id, name: store.name, ownerPhone: store.whatsappNumber ?? undefined, whatsappInstanceId: store.whatsappInstance ?? undefined, whatsappToken: store.whatsappApiKey ?? undefined },
          );
        } catch (err) {
          logger.error({ err, cartId: row.id }, "Failed to send escalation WhatsApp");
        }
      }
    } else {
      // Email fallback
      const email = row.customerEmail?.trim();
      if (email) {
        try {
          const { sendAbandonedCartEmail } = await import("../lib/email");
          await sendAbandonedCartEmail(email, { storeName: store.name, customerName: row.customerName ?? "Customer", items, summary });
        } catch (err) {
          logger.error({ err, cartId: row.id }, "Failed to send abandoned cart email");
        }
      }
    }
    await markReminderSent(row.id, reminderNum <= 2 ? "whatsapp" : "email");
  }
}

/** Process expired Redis cart sessions — creates snapshots for carts not recovered. */
export async function processExpiredCartSessions() {
  if (!redis || redis.status !== "ready") return;
  try {
    // Scan for abandoned cart session keys
    let cursor = "0";
    do {
      const [nextCursor, keys] = await redis.scan(cursor, "MATCH", "cart:session:*", "COUNT", 50);
      cursor = nextCursor;
      for (const key of keys) {
        const raw = await redis.get(key);
        if (!raw) continue;
        const data = JSON.parse(raw);
        if (!data.items?.length) continue;
        const [, , storeId, sessionId] = key.split(":");

        // Check if order exists for this session
        const { db } = await import("../db");
        const { eq } = await import("drizzle-orm");
        const { ordersTable } = await import("../db/schema");

        // Delete key regardless to avoid re-processing
        await redis.del(key);

        const [existing] = await db
          .select({ id: ordersTable.id })
          .from(ordersTable)
          .where(eq(ordersTable.id, sessionId))
          .limit(1);

        if (!existing) {
          await recordAbandonedSnapshot({
            storeId,
            items: data.items,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            customerEmail: data.customerEmail,
          });
        }
      }
    } while (cursor !== "0");
  } catch (err) {
    logger.error({ err }, "processExpiredCartSessions error");
  }
}

export function markCartsRecoveredForOrder(storeId: string, customerPhone: string) {
  return markRecoveredByPhone(storeId, customerPhone);
}
