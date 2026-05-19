import { and, desc, eq, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { abandonedCartsTable, db, pool } from "../db";

export async function insertAbandonedCart(data: typeof abandonedCartsTable.$inferInsert) {
  const colMap: Record<string, string> = {
    storeId: "store_id",
    customerPhone: "customer_phone",
    customerName: "customer_name",
    customerEmail: "customer_email",
    items: "items",
    recovered: "recovered",
    source: "source",
    reminderSentAt: "reminder_sent_at",
    reminderCount: "reminder_count",
    lastChannel: "last_channel",
    createdAt: "created_at",
  };
  const keys = Object.keys(data);
  const cols = keys.map((k) => `"${colMap[k]}"`).join(", ");
  const vals = keys.map((_, i) => `$${i + 1}`).join(", ");
  const params = keys.map((k) => {
    const v = (data as Record<string, unknown>)[k];
    return k === "items" && v ? JSON.stringify(v) : v;
  });
  const result = await pool.query(
    `INSERT INTO "abandoned_carts" (${cols}) VALUES (${vals}) RETURNING *`,
    params,
  );
  return result.rows[0] ?? null;
}

export async function listDueForReminder(params: { olderThanMinutes: number; limit: number }) {
  const cutoff = new Date(Date.now() - params.olderThanMinutes * 60_000);
  return db
    .select()
    .from(abandonedCartsTable)
    .where(
      and(
        eq(abandonedCartsTable.recovered, false),
        isNull(abandonedCartsTable.reminderSentAt),
        lt(abandonedCartsTable.createdAt, cutoff),
        sql`coalesce(jsonb_array_length(${abandonedCartsTable.items}::jsonb), 0) > 0`,
        isNotNull(abandonedCartsTable.customerPhone),
      ),
    )
    .orderBy(desc(abandonedCartsTable.createdAt))
    .limit(params.limit);
}

/** Find carts that need escalation (reminder already sent but not recovered). */
export async function listDueForEscalation(params: { olderThanMinutes: number; maxReminders: number; limit: number }) {
  const cutoff = new Date(Date.now() - params.olderThanMinutes * 60_000);
  return db
    .select()
    .from(abandonedCartsTable)
    .where(
      and(
        eq(abandonedCartsTable.recovered, false),
        isNotNull(abandonedCartsTable.reminderSentAt),
        lt(abandonedCartsTable.reminderSentAt, cutoff),
        lt(abandonedCartsTable.reminderCount, params.maxReminders),
        sql`coalesce(jsonb_array_length(${abandonedCartsTable.items}::jsonb), 0) > 0`,
        or(
          isNotNull(abandonedCartsTable.customerPhone),
          isNotNull(abandonedCartsTable.customerEmail),
        ),
      ),
    )
    .orderBy(desc(abandonedCartsTable.createdAt))
    .limit(params.limit);
}

export async function markReminderSent(id: string, channel: string) {
  const result = await pool.query(
    `UPDATE "abandoned_carts" SET "reminder_sent_at" = $1, "reminder_count" = "reminder_count" + 1, "last_channel" = $2 WHERE "id" = $3 RETURNING *`,
    [new Date(), channel, id],
  );
  return result.rows[0] ?? null;
}

export async function markRecoveredByPhone(storeId: string, phone: string) {
  const clean = phone.replace(/\D/g, "");
  if (!clean) return 0;
  const result = await pool.query(
    `UPDATE "abandoned_carts" SET "recovered" = true WHERE "store_id" = $1 AND regexp_replace("customer_phone", '[^0-9]', '', 'g') = $2`,
    [storeId, clean],
  );
  return result.rowCount ?? 0;
}

export async function getAbandonedCarts(storeId: string) {
  return db
    .select()
    .from(abandonedCartsTable)
    .where(eq(abandonedCartsTable.storeId, storeId))
    .orderBy(desc(abandonedCartsTable.createdAt));
}

export async function recoverCart(id: string) {
  await pool.query(
    `UPDATE "abandoned_carts" SET "recovered" = true WHERE "id" = $1`,
    [id],
  );
}
