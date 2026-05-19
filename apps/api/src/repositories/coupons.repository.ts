import { and, eq } from "drizzle-orm";
import { pool, db, couponsTable } from "../db";

const couponColumnMap: Record<string, string> = {
  id: "id",
  storeId: "store_id",
  code: "code",
  type: "type",
  value: "value",
  minOrder: "min_order",
  usageLimit: "usage_limit",
  usedCount: "used_count",
  isActive: "is_active",
  expiresAt: "expires_at",
  rules: "rules",
  customerGroup: "customer_group",
};

export async function createCoupon(data: typeof couponsTable.$inferInsert) {
  const keys = Object.keys(data) as (keyof typeof data)[];
  const cols = keys.map((k) => couponColumnMap[k] ?? k);
  const vals = keys.map((k) => {
    const v = data[k];
    return v !== null && typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v;
  });
  const placeholders = vals.map((_, i) => `$${i + 1}`);
  const { rows } = await pool.query(
    `INSERT INTO "coupons" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
    vals
  );
  return rows[0];
}

export async function listCouponsByStore(storeId: string) {
  return db.select().from(couponsTable).where(eq(couponsTable.storeId, storeId));
}

export async function findCouponById(id: string) {
  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.id, id)).limit(1);
  return coupon ?? null;
}

export async function findCouponByCode(storeId: string, code: string) {
  const [coupon] = await db
    .select()
    .from(couponsTable)
    .where(and(eq(couponsTable.storeId, storeId), eq(couponsTable.code, code)))
    .limit(1);
  return coupon ?? null;
}

export async function updateCoupon(id: string, data: Partial<typeof couponsTable.$inferInsert>) {
  const keys = Object.keys(data) as (keyof typeof data)[];
  if (keys.length === 0) return null;
  const cols = keys.map((k) => couponColumnMap[k] ?? k);
  const vals = keys.map((k) => {
    const v = data[k];
    return v !== null && typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v;
  });
  const setClause = cols.map((c, i) => `"${c}" = $${i + 1}`).join(", ");
  const { rows } = await pool.query(
    `UPDATE "coupons" SET ${setClause} WHERE "id" = $${keys.length + 1} RETURNING *`,
    [...vals, id]
  );
  return rows[0] ?? null;
}

export async function deleteCoupon(id: string) {
  const { rows } = await pool.query(`DELETE FROM "coupons" WHERE "id" = $1 RETURNING *`, [id]);
  return rows[0] ?? null;
}

