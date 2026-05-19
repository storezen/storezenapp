import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { pool, db, ordersTable, productsTable, storePagesTable, storesTable } from "../db";

function jsonify(v: unknown) {
  return v !== null && typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v;
}

function buildSetClause(keys: string[], colMap: Record<string, string>, startIndex: number = 1) {
  return keys.map((k, i) => `"${colMap[k] ?? k}" = $${startIndex + i}`).join(", ");
}

const storeColMap: Record<string, string> = {
  id: "id",
  userId: "user_id",
  name: "name",
  slug: "slug",
  description: "description",
  email: "email",
  logo: "logo",
  favicon: "favicon",
  theme: "theme",
  themeColors: "theme_colors",
  themeSettings: "theme_settings",
  tiktokPixel: "tiktok_pixel",
  metaPixel: "meta_pixel",
  whatsappNumber: "whatsapp_number",
  whatsappProvider: "whatsapp_provider",
  whatsappApiKey: "whatsapp_api_key",
  whatsappInstance: "whatsapp_instance",
  deliverySettings: "delivery_settings",
  paymentMethods: "payment_methods",
  notificationSettings: "notification_settings",
  homeBlocks: "home_blocks",
  isActive: "is_active",
  updatedAt: "updated_at",
};

export async function findStoreBySlug(slug: string) {
  const [store] = await db.select().from(storesTable).where(eq(storesTable.slug, slug)).limit(1);
  return store ?? null;
}

export async function findStoreByUserId(userId: string) {
  const [store] = await db.select().from(storesTable).where(eq(storesTable.userId, userId)).limit(1);
  return store ?? null;
}

export async function findStoreById(id: string) {
  const [store] = await db.select().from(storesTable).where(eq(storesTable.id, id)).limit(1);
  return store ?? null;
}

export async function updateStoreById(id: string, data: Partial<typeof storesTable.$inferInsert>) {
  const keys = Object.keys(data) as (keyof typeof data)[];
  if (keys.length === 0) return null;
  const vals = keys.map((k) => jsonify(data[k]));
  const setClause = buildSetClause(keys, storeColMap);
  const { rows } = await pool.query(
    `UPDATE "stores" SET ${setClause} WHERE "id" = $${keys.length + 1} RETURNING *`,
    [...vals, id]
  );
  return rows[0] ?? null;
}

export async function upsertStorePages(storeId: string, homeBlocks: unknown) {
  const hb = typeof homeBlocks === "object" && homeBlocks !== null ? JSON.stringify(homeBlocks) : homeBlocks;
  const { rows: updated } = await pool.query(
    `UPDATE "store_pages" SET "home_blocks" = $1, "updated_at" = $2 WHERE "store_id" = $3 RETURNING *`,
    [hb, new Date(), storeId]
  );
  if (updated.length > 0) return updated[0];

  const { rows } = await pool.query(
    `INSERT INTO "store_pages" ("id", "store_id", "home_blocks", "updated_at") VALUES ($1, $2, $3, $4) RETURNING *`,
    [randomUUID(), storeId, hb, new Date()]
  );
  return rows[0];
}

export async function getStorePages(storeId: string) {
  const [pages] = await db.select().from(storePagesTable).where(eq(storePagesTable.storeId, storeId)).limit(1);
  return pages ?? null;
}

export async function getStoreStats(storeId: string) {
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [today] = await db
    .select({
      orders: sql<number>`count(*)::int`,
      revenue: sql<string>`coalesce(sum(${ordersTable.total}), 0)::text`,
    })
    .from(ordersTable)
    .where(and(eq(ordersTable.storeId, storeId), gte(ordersTable.createdAt, dayStart), lte(ordersTable.createdAt, now)));

  const [month] = await db
    .select({
      orders: sql<number>`count(*)::int`,
      revenue: sql<string>`coalesce(sum(${ordersTable.total}), 0)::text`,
    })
    .from(ordersTable)
    .where(and(eq(ordersTable.storeId, storeId), gte(ordersTable.createdAt, monthStart), lte(ordersTable.createdAt, now)));

  const [productsAgg] = await db
    .select({
      totalProducts: sql<number>`count(*)::int`,
      lowStock: sql<number>`count(*) filter (where ${productsTable.stock} <= ${productsTable.lowStockThreshold})::int`,
    })
    .from(productsTable)
    .where(eq(productsTable.storeId, storeId));

  const [pendingAgg] = await db
    .select({
      pendingOrders: sql<number>`count(*) filter (where ${ordersTable.orderStatus} = 'new')::int`,
    })
    .from(ordersTable)
    .where(eq(ordersTable.storeId, storeId));

  return {
    todayOrders: today?.orders ?? 0,
    todayRevenue: Number(today?.revenue ?? 0),
    monthOrders: month?.orders ?? 0,
    monthRevenue: Number(month?.revenue ?? 0),
    totalProducts: productsAgg?.totalProducts ?? 0,
    pendingOrders: pendingAgg?.pendingOrders ?? 0,
    lowStockCount: productsAgg?.lowStock ?? 0,
  };
}

