import { and, desc, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "../db";
import { notificationsTable, notificationQueueTable, ordersTable, storesTable, usersTable } from "../db/schema";
import { redis } from "../lib/cache";
import { logger } from "../lib/logger";
import { sendOrderConfirmationEmail, sendOrderShippedEmail, sendOrderDeliveredEmail, sendOrderCancelledEmail, sendOrderReturnedEmail, sendOrderRefundedEmail, sendCustomerOrderConfirmationEmail, sendCustomerOrderShippedEmail, sendPasswordResetEmail } from "../lib/email";
import { eventBus, type EventType, type EventPayload } from "./eventBus";
import { io } from "../app";

// ── Types ──
export type NotificationType = "order_created" | "order_confirmed" | "order_status_updated" | "order_shipped" | "order_delivered" | "order_cancelled" | "order_returned" | "order_refunded" | "low_stock" | "new_customer" | "password_reset_requested" | "password_reset_completed" | "user_registered";
export type NotificationChannel = "in_app" | "email" | "whatsapp";

interface NotifInput {
  storeId: string;
  type: NotificationType;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
}

// ── In-app notifications ──

export async function createInAppNotification(input: NotifInput): Promise<void> {
  const [notif] = await db.insert(notificationsTable).values({
    storeId: input.storeId,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
    data: input.data ?? null,
  }).returning({ id: notificationsTable.id });

  // Push real-time update to store dashboard via Socket.io
  if (io) {
    io.to(`store_${input.storeId}`).emit("notification:new", {
      id: notif?.id,
      type: input.type,
      title: input.title,
      body: input.body,
      data: input.data,
      createdAt: new Date().toISOString(),
    });
  }
}

export async function getNotifications(storeId: string, limit = 50, offset = 0) {
  const rows = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.storeId, storeId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(limit)
    .offset(offset);
  return rows;
}

export async function getUnreadCount(storeId: string): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notificationsTable)
    .where(and(eq(notificationsTable.storeId, storeId), eq(notificationsTable.read, false)));
  return rows[0]?.count ?? 0;
}

export async function markNotificationRead(id: string, storeId: string): Promise<void> {
  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.storeId, storeId)));
}

export async function markAllRead(storeId: string): Promise<void> {
  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.storeId, storeId), eq(notificationsTable.read, false)));
}

// ── Queue management (Redis list + PG table for retry) ──

interface QueueItem {
  id: string;
  storeId: string;
  channel: NotificationChannel;
  type: NotificationType;
  recipient: string;
  payload: Record<string, unknown>;
}

const QUEUE_KEY = "notif:queue";

export async function enqueue(item: Omit<QueueItem, "id">): Promise<void> {
  const id = randomUUID();
  const payload = JSON.stringify({ ...item, id });

  // Always persist to PG for retry tracking
  await db.insert(notificationQueueTable).values({
    id,
    storeId: item.storeId,
    channel: item.channel,
    type: item.type,
    recipient: item.recipient,
    payload: item.payload,
    status: "pending",
  });

  // Push to Redis for fast processing
  if (redis?.status === "ready") {
    await redis.rpush(QUEUE_KEY, payload).catch((err) => logger.error({ err }, "Notification enqueue failed"));
  }
}

/** Process pending notifications from the Redis queue. Returns count processed. */
export async function processQueue(): Promise<number> {
  if (redis?.status !== "ready") return 0;
  let processed = 0;

  try {
    while (true) {
      const raw = await redis.lpop(QUEUE_KEY, 10);
      if (!raw || raw.length === 0) break;

      for (const itemStr of raw) {
        const item = JSON.parse(itemStr) as QueueItem;
        processed++;
        await deliver(item);
      }
    }
  } catch (err) {
    logger.error({ err }, "notification queue processing error");
  }

  return processed;
}

/** Retry failed notifications from the PG table. */
export async function retryFailedNotifications(batch = 20): Promise<number> {
  const failed = await db
    .select()
    .from(notificationQueueTable)
    .where(
      and(
        eq(notificationQueueTable.status, "failed"),
        sql`${notificationQueueTable.retryCount} < ${notificationQueueTable.maxRetries}`,
      ),
    )
    .limit(batch);

  let retried = 0;
  for (const item of failed) {
    try {
      await deliver({
        id: item.id,
        storeId: item.storeId!,
        channel: item.channel as NotificationChannel,
        type: item.type as NotificationType,
        recipient: item.recipient!,
        payload: (item.payload ?? {}) as Record<string, unknown>,
      });
      retried++;
    } catch (err) {
      logger.error({ err, id: item.id }, "retry failed notification");
    }
  }
  return retried;
}

// ── Delivery ──

async function deliver(item: QueueItem): Promise<void> {
  const start = Date.now();

  try {
    await db
      .update(notificationQueueTable)
      .set({ status: "processing" })
      .where(eq(notificationQueueTable.id, item.id));

    switch (item.channel) {
      case "email": {
        const order = item.payload.order as Record<string, unknown> | undefined;
        const storeName = (item.payload.storeName as string) || "Store";
        const recipientType = item.payload.recipientType as string | undefined;

        if (item.type === "password_reset_requested") {
          await sendPasswordResetEmail(
            item.recipient,
            item.payload.resetToken as string,
          );
        } else if (item.type === "order_created" && order) {
          if (recipientType === "customer") {
            await sendCustomerOrderConfirmationEmail(item.recipient, order as any, storeName);
          } else {
            await sendOrderConfirmationEmail(item.recipient, order as any, storeName);
          }
        } else if (item.type === "order_shipped" && order) {
          if (recipientType === "customer") {
            await sendCustomerOrderShippedEmail(item.recipient, order as any, storeName);
          } else {
            await sendOrderShippedEmail(item.recipient, order as any, storeName);
          }
        } else if (item.type === "order_delivered" && order) {
          await sendOrderDeliveredEmail(item.recipient, order as any, storeName);
        } else if (item.type === "order_cancelled" && order) {
          await sendOrderCancelledEmail(item.recipient, order as any, storeName);
        } else if (item.type === "order_returned" && order) {
          await sendOrderReturnedEmail(item.recipient, order as any, storeName);
        } else if (item.type === "order_refunded" && order) {
          await sendOrderRefundedEmail(item.recipient, order as any, storeName);
        }
        break;
      }
      case "in_app":
        await createInAppNotification({
          storeId: item.storeId,
          type: item.type,
          title: item.payload.title as string || item.type,
          body: item.payload.body as string || undefined,
          data: item.payload,
        });
        break;
      case "whatsapp":
        // WhatsApp handled by existing whatsappAutomation.ts
        break;
    }

    await db
      .update(notificationQueueTable)
      .set({ status: "sent", processedAt: new Date() })
      .where(eq(notificationQueueTable.id, item.id));
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unknown error";
    const newRetryCount = sql`${notificationQueueTable.retryCount} + 1`;

    await db
      .update(notificationQueueTable)
      .set({
        status: sql`CASE WHEN ${newRetryCount} >= ${notificationQueueTable.maxRetries} THEN 'failed' ELSE 'pending' END`,
        retryCount: newRetryCount,
        lastError: errMsg.slice(0, 500),
        processedAt: new Date(),
      })
      .where(eq(notificationQueueTable.id, item.id));

    // If still has retries, re-enqueue to Redis
    const updated = await db
      .select({ retryCount: notificationQueueTable.retryCount, maxRetries: notificationQueueTable.maxRetries })
      .from(notificationQueueTable)
      .where(eq(notificationQueueTable.id, item.id))
      .limit(1);

    const u = updated[0];
    if (u && u.retryCount! < u.maxRetries! && redis?.status === "ready") {
      await redis.rpush(QUEUE_KEY, JSON.stringify(item)).catch((err) => logger.error({ err }, "Notification requeue failed"));
    }

    logger.error({ err, id: item.id, channel: item.channel, took: Date.now() - start }, "notification delivery failed");
  }
}

// ── Event handler — called from EventBus subscribers ──

interface OrderForEmail {
  id: string;
  customerName: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  customerEmail?: string;
}

export async function handleOrderNotification(event: EventPayload): Promise<void> {
  const { storeId, orderId, eventType } = event;

  // Find the order + store to get context
  const order = await db.query.ordersTable.findFirst({
    where: eq(ordersTable.id, orderId),
    columns: { id: true, customerName: true, customerPhone: true, customerEmail: true, items: true, total: true },
  });
  if (!order) return;

  const store = await db.query.storesTable.findFirst({
    where: eq(storesTable.id, storeId),
    columns: { userId: true, name: true, whatsappNumber: true },
  });
  if (!store) return;

  // Get store owner email
  const owner = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, store.userId),
    columns: { email: true },
  });

  const items: Array<{ name: string; quantity: number; price: number }> = Array.isArray(order.items) ? order.items.map((i: any) => ({
    name: i.name || i.productName || "Item",
    quantity: i.qty || i.quantity || 1,
    price: Number(i.price || i.unitPrice || 0),
  })) : [];

  const total = Number(order.total);

  // ── In-app notification (always) ──
  const notifType = eventType as NotificationType;
  await createInAppNotification({
    storeId,
    type: notifType,
    title: eventType === "order_created" ? "New Order" : eventType === "order_shipped" ? "Order Shipped" : eventType === "order_delivered" ? "Order Delivered" : eventType === "order_cancelled" ? "Order Cancelled" : eventType === "order_returned" ? "Order Returned" : eventType === "order_refunded" ? "Refund Processed" : `Order ${eventType}`,
    body: `${order.customerName} — ${items.length} item(s), ${total.toLocaleString()} PKR`,
    data: { orderId, eventType, total },
  });

  // ── Email to store owner ──
  if (owner?.email) {
    const orderForEmail: OrderForEmail = {
      id: order.id,
      customerName: order.customerName,
      items,
      total,
    };

    if (eventType === "order_created" || eventType === "order_shipped" || eventType === "order_delivered" || eventType === "order_cancelled" || eventType === "order_returned") {
      await enqueue({
        storeId,
        channel: "email",
        type: notifType,
        recipient: owner.email,
        payload: { order: orderForEmail, storeName: store.name, title: notifType, body: `${order.customerName} — ${eventType}`, recipientType: "owner" },
      });
    }
  }

  // ── Email to customer (if email available) ──
  if (order.customerEmail) {
    const orderForCustomer: OrderForEmail = {
      id: order.id,
      customerName: order.customerName,
      items,
      total,
    };

    if (["order_created", "order_shipped", "order_delivered", "order_cancelled", "order_returned", "order_refunded"].includes(eventType)) {
      await enqueue({
        storeId,
        channel: "email",
        type: notifType,
        recipient: order.customerEmail,
        payload: { order: orderForCustomer, storeName: store.name, recipientType: "customer" },
      });
    }
  }
}

// ── User event handler (password reset, registration) ──

export async function handleUserEvent(event: EventPayload): Promise<void> {
  const { eventType, metadata } = event;

  if (eventType === "password_reset_requested") {
    const email = metadata?.email as string;
    const resetToken = metadata?.resetToken as string;
    if (!email || !resetToken) return;

    await enqueue({
      storeId: metadata?.storeId as string || "system",
      channel: "email",
      type: "password_reset_requested" as NotificationType,
      recipient: email,
      payload: {
        resetToken,
        recipientType: "user",
        title: "Password Reset",
        body: "Password reset link requested",
      },
    });
  }
}

// ── Initializer — subscribe to EventBus ──

const NOTIFICATION_EVENTS: EventType[] = ["order_created", "order_confirmed", "order_shipped", "order_delivered", "order_cancelled", "order_returned", "order_refunded"];
const USER_EVENTS: EventType[] = ["password_reset_requested", "password_reset_completed"];

export function initializeNotificationService(): void {
  for (const ev of NOTIFICATION_EVENTS) {
    eventBus.on(ev, (payload: EventPayload) => {
      handleOrderNotification(payload).catch((err) =>
        logger.error({ err, event: ev, orderId: payload.orderId }, "notification handler error"),
      );
    });
  }

  for (const ev of USER_EVENTS) {
    eventBus.on(ev, (payload: EventPayload) => {
      handleUserEvent(payload).catch((err) =>
        logger.error({ err, event: ev }, "user notification handler error"),
      );
    });
  }

  logger.info("[NotificationService] Initialized — listening for order and user events");
}
