import { eq, ne } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, shipmentsTable, storesTable, ordersTable, orderStatusHistoryTable } from "../../db";
import { logger } from "../../lib/logger";
import { getShippingService } from "./index";
import { emitOrderEvent } from "../eventBus";

function shippingApiKeyFromStore(
  store: typeof storesTable.$inferSelect,
  courier: string,
): string {
  const deliverySettings =
    store.deliverySettings && typeof store.deliverySettings === "object"
      ? (store.deliverySettings as Record<string, unknown>)
      : {};
  const shippingSettings =
    deliverySettings.shipping && typeof deliverySettings.shipping === "object"
      ? (deliverySettings.shipping as Record<string, unknown>)
      : {};
  const credsByCourier =
    shippingSettings.couriers && typeof shippingSettings.couriers === "object"
      ? (shippingSettings.couriers as Record<string, unknown>)
      : {};
  const credsFor = credsByCourier[courier];
  const creds = credsFor && typeof credsFor === "object" ? (credsFor as Record<string, unknown>) : {};
  return String(creds.apiKey ?? "");
}

function shippingConfigFromStore(
  store: typeof storesTable.$inferSelect,
  courier: string,
): Record<string, unknown> {
  const deliverySettings =
    store.deliverySettings && typeof store.deliverySettings === "object"
      ? (store.deliverySettings as Record<string, unknown>)
      : {};
  const shippingSettings =
    deliverySettings.shipping && typeof deliverySettings.shipping === "object"
      ? (deliverySettings.shipping as Record<string, unknown>)
      : {};
  const credsByCourier =
    shippingSettings.couriers && typeof shippingSettings.couriers === "object"
      ? (shippingSettings.couriers as Record<string, unknown>)
      : {};
  const credsFor = credsByCourier[courier];
  return credsFor && typeof credsFor === "object" ? (credsFor as Record<string, unknown>) : {};
}

export async function syncAllShipmentStatuses(): Promise<{ scanned: number; updated: number }> {
  const shipments = await db
    .select()
    .from(shipmentsTable)
    .where(ne(shipmentsTable.status, "delivered"));

  let updated = 0;
  for (const shipment of shipments) {
    if (!shipment.trackingNumber || !shipment.courier) continue;

    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, shipment.storeId)).limit(1);
    if (!store) continue;

    const apiKey = shippingApiKeyFromStore(store, shipment.courier);
    if (!apiKey) continue;

    const svc = getShippingService();
    const provider = svc.getProvider(shipment.courier);

    if (!provider) {
      logger.warn({ courier: shipment.courier }, "Shipment sync: provider not registered, registering on-the-fly");
      const cfg = shippingConfigFromStore(store, shipment.courier);
      svc.registerProviderWithConfig(shipment.courier, {
        apiKey,
        ...cfg,
      } as Parameters<typeof svc.registerProviderWithConfig>[1]);
    }

    try {
      const tracked = await svc.trackShipment(shipment.courier, shipment.trackingNumber);
      if (!tracked) {
        logger.warn({ shipmentId: shipment.id }, "Shipment sync: tracking returned null");
        continue;
      }
      const prevShipmentStatus = shipment.status;
      await db
        .update(shipmentsTable)
        .set({
          status: tracked.status,
          rawStatus: tracked as unknown as Record<string, unknown>,
          updatedAt: new Date(),
        })
        .where(eq(shipmentsTable.id, shipment.id));
      updated += 1;

      // Propagate shipment status to order status if terminal
      if (tracked.status === "delivered" && prevShipmentStatus !== "delivered") {
        const [order] = await db
          .select()
          .from(ordersTable)
          .where(eq(ordersTable.id, shipment.orderId))
          .limit(1);
        if (order && order.orderStatus !== "delivered") {
          const prevOrderStatus = order.orderStatus ?? "new";
          await db
            .update(ordersTable)
            .set({ orderStatus: "delivered", updatedAt: new Date() })
            .where(eq(ordersTable.id, shipment.orderId));
          await db.insert(orderStatusHistoryTable).values({
            id: randomUUID(),
            orderId: shipment.orderId,
            storeId: shipment.storeId,
            previousStatus: prevOrderStatus,
            nextStatus: "delivered",
            changedBy: "system",
            actorType: "system",
          });
          emitOrderEvent(shipment.orderId, shipment.storeId, "order_delivered", prevOrderStatus, "delivered", {
            updatedBy: "system",
            actorType: "system",
            courier: shipment.courier,
            trackingNumber: shipment.trackingNumber,
          });
        }
      }

      if (tracked.status === "returned" && prevShipmentStatus !== "returned") {
        const [order] = await db
          .select()
          .from(ordersTable)
          .where(eq(ordersTable.id, shipment.orderId))
          .limit(1);
        if (order && order.orderStatus !== "returned") {
          const prevOrderStatus = order.orderStatus ?? "new";
          await db
            .update(ordersTable)
            .set({ orderStatus: "returned", updatedAt: new Date() })
            .where(eq(ordersTable.id, shipment.orderId));
          await db.insert(orderStatusHistoryTable).values({
            id: randomUUID(),
            orderId: shipment.orderId,
            storeId: shipment.storeId,
            previousStatus: prevOrderStatus,
            nextStatus: "returned",
            changedBy: "system",
            actorType: "system",
          });
          emitOrderEvent(shipment.orderId, shipment.storeId, "order_returned", prevOrderStatus, "returned", {
            updatedBy: "system",
            actorType: "system",
            courier: shipment.courier,
            trackingNumber: shipment.trackingNumber,
          });
        }
      }
    } catch (err) {
      logger.warn({ err, shipmentId: shipment.id }, "Shipment sync failed for row");
    }
  }

  logger.info({ scanned: shipments.length, updated }, "Shipment sync tick");
  return { scanned: shipments.length, updated };
}
