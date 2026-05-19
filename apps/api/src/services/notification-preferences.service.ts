import { and, eq } from "drizzle-orm";
import { db, pool } from "../db";
import { notificationPreferencesTable } from "../db/schema";

export async function getNotificationPreferences(storeId: string) {
  const rows = await db
    .select()
    .from(notificationPreferencesTable)
    .where(eq(notificationPreferencesTable.storeId, storeId));
  return rows;
}

export async function upsertNotificationPreference(
  storeId: string,
  channel: string,
  eventType: string,
  enabled: boolean,
) {
  const existing = await db
    .select()
    .from(notificationPreferencesTable)
    .where(
      and(
        eq(notificationPreferencesTable.storeId, storeId),
        eq(notificationPreferencesTable.channel, channel),
        eq(notificationPreferencesTable.eventType, eventType),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    await pool.query(
      `UPDATE notification_preferences SET enabled = $1 WHERE store_id = $2 AND channel = $3 AND event_type = $4`,
      [enabled, storeId, channel, eventType],
    );
  } else {
    await pool.query(
      `INSERT INTO notification_preferences (store_id, channel, event_type, enabled) VALUES ($1, $2, $3, $4)`,
      [storeId, channel, eventType, enabled],
    );
  }
}
