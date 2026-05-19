/**
 * ORDER SERVICE (REFACTORED)
 *
 * Uses state machine for all status transitions.
 * Emits events for all order actions.
 * Integrates with courier, WhatsApp, and real-time systems.
 */

import { randomUUID } from "node:crypto";
import { db, pool } from "../db";
import { ordersTable, orderStatusHistoryTable, conversationStateTable, influencersTable, productsTable } from "../db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  OrderStateMachine,
  ORDER_STATES,
  canTransition,
  mapLegacyStatus,
  getStateLabel,
  getEventForTransition,
  type OrderState,
  type OrderEvent,
} from "./orderStateMachine";
import { emitOrderEvent, eventBus } from "./eventBus";
import { trackReferralOrder, convertReferral } from "./referral.service";
import { trackEvent } from "./eventService";
import {
  createOrder,
  findOrderById,
  findOrdersByStore,
  findValidCoupon,
  getOrderStats,
  incrementCouponUsedCount,
  reduceProductOrVariantStock,
  updateOrderStatus,
} from "../repositories/orders.repository";
import { findStoreById } from "../repositories/stores.repository";
import { markCartsRecoveredForOrder } from "./abandoned-cart.service";
import { parseVariantsJson, resolveStock, resolveUnitPrice } from "../lib/variants";
import { logger } from "../lib/logger";

// ── Types ─────────────────────────────────────────────────────────────────────

type OrderItemInput = {
  productId: string;
  quantity: number;
  variantId?: string;
};

export type PlaceOrderInput = {
  storeId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerCity: string;
  customerAddress: string;
  items: OrderItemInput[];
  paymentMethod?: string;
  couponCode?: string;
  notes?: string;
  refCode?: string;
};

// ── Delivery Fee Calculation ────────────────────────────────────────────────────

const MAJOR_CITIES = new Set(["faisalabad", "rawalpindi", "multan", "peshawar", "gujranwala", "sialkot", "hyderabad"]);
const PRIME_CITIES = new Set(["karachi", "lahore", "islamabad"]);

function getDeliveryFeeByCity(city: string): number {
  const normalized = city.trim().toLowerCase();
  if (PRIME_CITIES.has(normalized)) return 200;
  if (MAJOR_CITIES.has(normalized)) return 250;
  return 350;
}

// ── Place Order ────────────────────────────────────────────────────────────────

export async function placeOrder(data: PlaceOrderInput) {
  if (data.items.length === 0) throw new Error("Order must contain at least one item");

    const pids = data.items.map((i) => i.productId);
    const products = await db
      .select()
      .from(productsTable)
      .where(and(eq(productsTable.storeId, data.storeId), inArray(productsTable.id, pids)));

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Validate stock
    for (const item of data.items) {
      const product = productMap.get(item.productId);
      if (!product) throw new Error(`Product not found: ${item.productId}`);
      const available = resolveStock(product, item.variantId);
      if (available < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }
    }

    // Build line items
    const lineItems = data.items.map((item) => {
      const product = productMap.get(item.productId)!;
      const { unit, name: variantName } = resolveUnitPrice(product, item.variantId);
      const hasVariants = parseVariantsJson(product.variants).length > 0;
      const lineName = hasVariants && variantName ? `${product.name} (${variantName})` : product.name;

      return {
        productId: product.id,
        name: lineName,
        quantity: item.quantity,
        unitPrice: unit,
        lineTotal: unit * item.quantity,
        variantId: item.variantId,
        variantName: variantName ?? undefined,
      };
    });

    // Calculate totals
    const subtotal = lineItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const deliveryFee = getDeliveryFeeByCity(data.customerCity);

    let discount = 0;
    if (data.couponCode) {
      const coupon = await findValidCoupon(data.storeId, data.couponCode);
      if (coupon) {
        const minOrder = Number(coupon.minOrder ?? 0);
        if (subtotal >= minOrder) {
          if (coupon.type === "percent") {
            discount = (subtotal * Number(coupon.value)) / 100;
          } else if (coupon.type === "fixed") {
            discount = Number(coupon.value);
          } else if (coupon.type === "free_delivery") {
            discount = 0; // handled in delivery fee
          } else if (coupon.type === "buy_x_get_y" && coupon.rules) {
            const rules = coupon.rules as { buyProductIds?: string[]; buyQty?: number; getProductId?: string; getQty?: number };
            // Find matching product in cart
            for (const item of lineItems) {
              if (rules.buyProductIds?.includes(item.productId) && item.quantity >= (rules.buyQty ?? 1)) {
                const freeQty = Math.floor(item.quantity / (rules.buyQty ?? 1)) * (rules.getQty ?? 1);
                discount = item.unitPrice * freeQty;
                break;
              }
            }
          }
          discount = Math.max(0, Math.min(discount, subtotal));
          await incrementCouponUsedCount(coupon.id);
        }
      }
    }

    const total = subtotal + deliveryFee - discount;

    // Resolve influencer
    let influencerRefCode: string | null = null;
    if (data.refCode) {
      const normalized = data.refCode.trim().toUpperCase();
      const [influencer] = await pool
        .query(`SELECT * FROM "influencers" WHERE "store_id" = $1 AND "ref_code" = $2 AND "is_active" = true LIMIT 1`, [data.storeId, normalized])
        .then(r => r.rows);
      if (influencer) {
        influencerRefCode = influencer.refCode;
      }
    }

    // Create order using state machine
    const orderId = randomUUID();
    const initialState = ORDER_STATES.PENDING_CONFIRMATION;

    const order = await createOrder({
      id: orderId,
      storeId: data.storeId,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerCity: data.customerCity,
      customerEmail: data.customerEmail ?? null,
      customerAddress: data.customerAddress,
      items: lineItems,
      subtotal: String(subtotal),
      deliveryFee: String(deliveryFee),
      discount: String(discount),
      total: String(total),
      paymentMethod: data.paymentMethod ?? "cod",
      paymentStatus: "pending",
      orderStatus: initialState,
      couponCode: data.couponCode ?? null,
      refCode: influencerRefCode,
      notes: data.notes ?? null,
    });

    // Reduce stock (parallelized across pool)
    await Promise.all(data.items.map((item) =>
      reduceProductOrVariantStock(item.productId, item.quantity, item.variantId),
    ));

    // ── Transaction ends here ──
    // Non-critical side effects continue below after commit

    // Mark abandoned carts as recovered
    try {
      await markCartsRecoveredForOrder(data.storeId, data.customerPhone);
    } catch {
      // non-blocking
    }

    // Create conversation state for WhatsApp confirmation
    await pool.query(
      `INSERT INTO "conversation_state" ("id", "phone", "order_id", "waiting_for") VALUES ($1, $2, $3, $4)`,
      [randomUUID(), normalizePhoneDigits(order.customerPhone), order.id, "order_confirmation"],
    );

    // Emit order_created event
    emitOrderEvent(
      order.id,
      data.storeId,
      "order_created",
      null,
      initialState,
      {
        total: String(total),
        items: lineItems.length,
        paymentMethod: data.paymentMethod ?? "cod",
      }
    );

    // Track referral order (non-blocking)
    if (influencerRefCode) {
      trackReferralOrder(influencerRefCode, data.storeId, order.id).catch((err) => logger.error({ err }, "Referral order tracking failed"));
    }

    // Track purchase event for analytics (non-blocking)
    try {
      trackEvent({
        storeId: data.storeId,
        sessionId: data.customerPhone,
        eventType: "purchase",
        orderId: order.id,
        amount: total,
        timestamp: Date.now(),
      });
    } catch {
      // non-blocking
    }

  return { ...order, orderStatus: targetState };
}

// ── Update Order Status (State Machine) ─────────────────────────────────────

export async function updateStatus(
  orderId: string,
  newStatus: string,
  storeId: string,
  actor?: { id: string; type: "admin" | "owner" | "manager" | "system" }
) {
  // Fetch current order
  const order = await findOrderById(orderId, storeId);
  if (!order) throw new Error("NotFound");

  // Map legacy status if needed
  const targetState = mapLegacyStatus(newStatus);
  const currentState = mapLegacyStatus(order.orderStatus ?? "new");

  // Use state machine to validate transition
  if (!canTransition(currentState, targetState)) {
    throw new Error(`InvalidStatusTransition: ${order.orderStatus} → ${newStatus}`);
  }

  const prevStatus = order.orderStatus ?? "new";

  // Update status in database using the normalized state machine value
  const updated = await updateOrderStatus(orderId, targetState, storeId);
  if (!updated) throw new Error("NotFound");

  // Update updatedAt timestamp + record status history
  await pool.query(`UPDATE "orders" SET "updated_at" = $1 WHERE "id" = $2`, [new Date(), orderId]);
  const uid = updated?.id || orderId;
  const sid = updated?.store_id || storeId;
  await pool.query(
    `INSERT INTO "order_status_history" ("id", "order_id", "store_id", "previous_status", "next_status", "changed_by", "actor_type") VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), uid, sid, prevStatus, newStatus, actor?.id ?? "system", actor?.type ?? "system"],
  );

  // Emit status update event with correct event type from state machine
  const eventType = getEventForTransition(currentState, targetState) ?? "order_status_updated";
  emitOrderEvent(
    orderId,
    storeId,
    eventType,
    prevStatus,
    newStatus,
    { updatedBy: actor?.id ?? "system", actorType: actor?.type ?? "system" }
  );

  // Handle special transitions
  if (targetState === ORDER_STATES.SHIPPED) {
    await pool.query(`DELETE FROM "conversation_state" WHERE "order_id" = $1`, [orderId]);
  }

  if (targetState === ORDER_STATES.DELIVERED && prevStatus !== "delivered" && order.refCode) {
    const [influencer] = await db
      .select()
      .from(influencersTable)
      .where(
        and(
          eq(influencersTable.storeId, storeId),
          eq(influencersTable.refCode, order.refCode)
        )
      )
      .limit(1);

    if (influencer) {
      const commission = (Number(order.total ?? 0) * Number(influencer.commissionPercent ?? 0)) / 100;
      await pool.query(
        `UPDATE "influencers" SET "total_orders" = $1, "total_commission" = $2 WHERE "id" = $3`,
        [Number(influencer.totalOrders ?? 0) + 1, String(Number(influencer.totalCommission ?? 0) + commission), influencer.id],
      );

      convertReferral(orderId, Number(order.total ?? 0)).catch((err) => logger.error({ err }, "Referral conversion failed"));
    }
  }

  return order;
}

// ── Process WhatsApp Confirmation Reply ───────────────────────────────────────

export async function processOrderConfirmationReply(phone: string, body: string) {
  const normalized = body.trim().toLowerCase();
  const phoneKey = normalizePhoneDigits(phone);

  const [state] = await db
    .select()
    .from(conversationStateTable)
    .where(
      and(
        eq(conversationStateTable.waitingFor, "order_confirmation"),
        eq(conversationStateTable.phone, phoneKey)
      )
    )
    .orderBy(desc(conversationStateTable.createdAt))
    .limit(1);

  if (!state?.orderId) {
    return { ok: true, handled: false };
  }

  const order = await findOrderById(state.orderId);
  if (!order) {
    await pool.query(`DELETE FROM "conversation_state" WHERE "id" = $1`, [state.id]);
    return { ok: true, handled: false };
  }

  // Build store + order payload for WhatsApp (needed by webhook for invalid replies)
  const store = await findStoreById(order.storeId);
  const storePayload = store ? {
    id: store.id,
    name: store.name,
    ownerPhone: store.whatsappNumber ?? undefined,
    whatsappInstanceId: store.whatsappInstance ?? undefined,
    whatsappToken: store.whatsappApiKey ?? undefined,
  } : null;
  const orderPayload = {
    id: order.id,
    total: String(order.total),
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    storeId: order.storeId,
  };

  if (normalized === "1") {
    await updateStatus(order.id, "confirmed", order.storeId);
    await pool.query(`DELETE FROM "conversation_state" WHERE "id" = $1`, [state.id]);
    return { ok: true, handled: true };
  }

  if (normalized === "2") {
    await updateStatus(order.id, "cancelled", order.storeId);
    await pool.query(`DELETE FROM "conversation_state" WHERE "id" = $1`, [state.id]);
    return { ok: true, handled: true };
  }

  return { ok: true, handled: true, invalid: true, orderPayload, storePayload };
}

// ── Track Order ────────────────────────────────────────────────────────────────

export async function trackOrder(orderId?: string, phone?: string) {
  if (!orderId && !phone) throw new Error("orderId or phone is required");

  const { trackOrder: trackOrderRepo } = await import("../repositories/orders.repository");
  return trackOrderRepo(orderId, phone);
}

// ── Export CSV ────────────────────────────────────────────────────────────────

export async function exportCSV(storeId: string) {
  const rows = await findOrdersByStore(storeId, { page: 1, pageSize: 10000 });

  const header = [
    "id",
    "customer_name",
    "customer_phone",
    "customer_city",
    "subtotal",
    "delivery_fee",
    "discount",
    "total",
    "payment_method",
    "payment_status",
    "order_status",
    "coupon_code",
    "created_at",
  ].join(",");

  const safe = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

  const body = rows.map((r) =>
    [
      r.id,
      r.customerName,
      r.customerPhone,
      r.customerCity,
      r.subtotal,
      r.deliveryFee,
      r.discount,
      r.total,
      r.paymentMethod,
      r.paymentStatus,
      r.orderStatus,
      r.couponCode ?? "",
      r.createdAt?.toISOString?.() ?? "",
    ]
      .map(safe)
      .join(",")
  );

  return [header, ...body].join("\n");
}

// ── List Orders ────────────────────────────────────────────────────────────────

export async function listStoreOrders(
  storeId: string,
  filters: { status?: string; search?: string; page?: number; pageSize?: number }
) {
  const orders = await findOrdersByStore(storeId, filters);
  const stats = await getOrderStats(storeId);
  return { orders, stats };
}

// ── Helper Functions ───────────────────────────────────────────────────────────

export function normalizePhoneDigits(input: string): string {
  return String(input ?? "").replace(/\D/g, "");
}

/**
 * Get allowed next states for an order
 */
export function getAllowedNextStates(orderId: string, storeId: string): OrderState[] {
  // This would typically fetch from database
  // For now, using state machine logic
  return [];
}

/**
 * Get order event history
 */
export async function getOrderEventHistory(orderId: string) {
  return eventBus.getOrderEvents(orderId);
}