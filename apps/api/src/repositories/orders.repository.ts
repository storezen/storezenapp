import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { parseVariantsJson } from "../lib/variants";
import { pool, db, ordersTable, productsTable } from "../db";
import { couponsTable } from "../db/schema";

type OrderFilters = {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
};

const DEFAULT_PAGE_SIZE = 20;

const ORDER_COL_MAP: Record<string, string> = {
  id: "id", storeId: "store_id", customerName: "customer_name", customerPhone: "customer_phone",
  customerEmail: "customer_email", customerCity: "customer_city", customerAddress: "customer_address",
  subtotal: "subtotal", deliveryFee: "delivery_fee", discount: "discount", total: "total",
  paymentMethod: "payment_method", paymentStatus: "payment_status", orderStatus: "order_status",
  couponCode: "coupon_code", refCode: "ref_code", notes: "notes", items: "items",
  isPaid: "is_paid", trackingNumber: "tracking_number", courierName: "courier_name",
  courierStatus: "courier_status", courierRaw: "courier_raw",
  createdAt: "created_at", updatedAt: "updated_at",
};

export async function createOrder(data: typeof ordersTable.$inferInsert) {
  const cols: string[] = [];
  const placeholders: string[] = [];
  const vals: any[] = [];
  let i = 0;
  for (const [key, v] of Object.entries(data)) {
    if (v === undefined) continue;
    const col = ORDER_COL_MAP[key] ?? key;
    i++;
    cols.push(`"${col}"`);
    placeholders.push(`$${i}`);
    vals.push(typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v);
  }
  const raw = await pool.query(
    `INSERT INTO "orders" (${cols.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
    vals,
  );
  return raw.rows[0];
}

function normalizeStatusFilter(status: string): string[] {
  const statusMap: Record<string, string[]> = {
    new: ["new", "pending_confirmation"],
    pending_confirmation: ["pending_confirmation", "new"],
    created: ["created", "new"],
  };
  return statusMap[status] || [status];
}

export async function findOrdersByStore(storeId: string, filters: OrderFilters) {
  const page = filters.page ?? 1;
  const pageSize = Math.min(filters.pageSize ?? DEFAULT_PAGE_SIZE, 500);
  const offset = (page - 1) * pageSize;

  const statusFilter = filters.status ? normalizeStatusFilter(filters.status) : undefined;

  return db
    .select()
    .from(ordersTable)
    .where(
      and(
        eq(ordersTable.storeId, storeId),
        statusFilter ? inArray(ordersTable.orderStatus, statusFilter) : undefined,
        filters.search
          ? or(
              ilike(ordersTable.customerName, `%${filters.search}%`),
              ilike(ordersTable.customerPhone, `%${filters.search}%`),
              ilike(ordersTable.id, `%${filters.search}%`),
            )
          : undefined,
      ),
    )
    .orderBy(desc(ordersTable.createdAt))
    .limit(pageSize)
    .offset(offset);
}

export async function findOrderById(id: string, storeId?: string) {
  const where = storeId
    ? and(eq(ordersTable.id, id), eq(ordersTable.storeId, storeId))
    : eq(ordersTable.id, id);
  const [order] = await db.select().from(ordersTable).where(where).limit(1);
  return order ?? null;
}

export async function updateOrderStatus(id: string, status: string, storeId?: string) {
  const cond = storeId
    ? `WHERE "id" = $1 AND "store_id" = $2`
    : `WHERE "id" = $1`;
  const vals = storeId ? [id, storeId] : [id];
  const raw = await pool.query(
    `UPDATE "orders" SET "order_status" = $${vals.length + 1} ${cond} RETURNING *`,
    [...vals, status],
  );
  return raw.rows?.[0] ?? null;
}

export async function trackOrder(orderId?: string, phone?: string) {
  const whereClause =
    orderId && phone
      ? and(eq(ordersTable.id, orderId), eq(ordersTable.customerPhone, phone))
      : orderId
        ? eq(ordersTable.id, orderId)
        : phone
          ? eq(ordersTable.customerPhone, phone)
          : undefined;

  if (!whereClause) return null;

  const [order] = await db.select().from(ordersTable).where(whereClause).orderBy(desc(ordersTable.createdAt)).limit(1);
  return order ?? null;
}

export async function getOrderStats(storeId: string) {
  const [stats] = await db
    .select({
      totalOrders: sql<number>`count(*)::int`,
      totalRevenue: sql<string>`coalesce(sum(${ordersTable.total}), 0)::text`,
      pendingOrders: sql<number>`count(*) filter (where ${ordersTable.orderStatus} in ('new', 'pending_confirmation'))::int`,
      newOrders: sql<number>`count(*) filter (where ${ordersTable.orderStatus} in ('new', 'pending_confirmation'))::int`,
      confirmedOrders: sql<number>`count(*) filter (where ${ordersTable.orderStatus} = 'confirmed')::int`,
      shippedOrders: sql<number>`count(*) filter (where ${ordersTable.orderStatus} in ('shipped', 'out_for_delivery'))::int`,
      deliveredOrders: sql<number>`count(*) filter (where ${ordersTable.orderStatus} = 'delivered')::int`,
    })
    .from(ordersTable)
    .where(eq(ordersTable.storeId, storeId));

  return {
    totalOrders: stats?.totalOrders ?? 0,
    totalRevenue: Number(stats?.totalRevenue ?? 0),
    pendingOrders: stats?.pendingOrders ?? 0,
    newOrders: stats?.newOrders ?? 0,
    confirmedOrders: stats?.confirmedOrders ?? 0,
    shippedOrders: stats?.shippedOrders ?? 0,
    deliveredOrders: stats?.deliveredOrders ?? 0,
  };
}

export async function findProductsByIds(storeId: string, ids: string[]) {
  if (ids.length === 0) return [];
  const rows: any[] = [];
  for (const id of ids) {
    const raw = await pool.query(`SELECT * FROM "products" WHERE "id" = $1 AND "store_id" = $2 LIMIT 1`, [id, storeId]);
    if (raw.rows.length > 0) rows.push(raw.rows[0]);
  }
  return rows;
}

export async function reduceProductStock(productId: string, qty: number) {
  await pool.query(`UPDATE "products" SET "stock" = GREATEST("stock" - $1, 0) WHERE "id" = $2`, [qty, productId]);
}

export async function reduceProductOrVariantStock(productId: string, qty: number, variantId?: string | null) {
  const [product] = await pool.query(`SELECT * FROM "products" WHERE "id" = $1 LIMIT 1`, [productId]).then(r => r.rows);
  if (!product) return;
  const list = parseVariantsJson(product.variants);
  if (variantId && list.length > 0) {
    const next = list.map((v: any) =>
      v.id === variantId ? { ...v, stock: Math.max(0, (v.stock ?? 0) - qty) } : v,
    );
    await pool.query(`UPDATE "products" SET "variants" = $1 WHERE "id" = $2`, [JSON.stringify(next), productId]);
    return;
  }
  await reduceProductStock(productId, qty);
}

export async function findValidCoupon(storeId: string, code: string) {
  const [coupon] = await db
    .select()
    .from(couponsTable)
    .where(and(eq(couponsTable.storeId, storeId), eq(couponsTable.code, code), eq(couponsTable.isActive, true)))
    .limit(1);
  return coupon ?? null;
}

export async function incrementCouponUsedCount(couponId: string) {
  await pool.query(`UPDATE "coupons" SET "used_count" = "used_count" + 1 WHERE "id" = $1`, [couponId]);
}

export type CustomerAggregate = {
  customerPhone: string;
  displayName: string;
  lastCity: string;
  orderCount: number;
  lastOrderAt: string;
  totalSpent: number;
};

export async function getCustomerAggregatesForStore(storeId: string): Promise<CustomerAggregate[]> {
  const rows = await db
    .select({
      customerPhone: ordersTable.customerPhone,
      displayName: sql<string>`max(${ordersTable.customerName})`.as("displayName"),
      lastCity: sql<string>`max(${ordersTable.customerCity})`.as("lastCity"),
      orderCount: sql<number>`count(*)::int`.as("orderCount"),
      lastOrderAt: sql<string>`max(${ordersTable.createdAt})::text`.as("lastOrderAt"),
      totalSpent: sql<string>`coalesce(sum(${ordersTable.total}::numeric),0)::text`.as("totalSpent"),
    })
    .from(ordersTable)
    .where(eq(ordersTable.storeId, storeId))
    .groupBy(ordersTable.customerPhone)
    .orderBy(desc(sql`max(${ordersTable.createdAt})`));
  return rows.map((r) => ({
    customerPhone: r.customerPhone,
    displayName: r.displayName,
    lastCity: r.lastCity,
    orderCount: r.orderCount,
    lastOrderAt: r.lastOrderAt,
    totalSpent: Number(r.totalSpent ?? 0),
  }));
}
