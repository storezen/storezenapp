import { and, eq } from "drizzle-orm";
import { db } from "../db";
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
    await db
      .update(notificationPreferencesTable)
      .set({ enabled })
      .where(
        and(
          eq(notificationPreferencesTable.storeId, storeId),
          eq(notificationPreferencesTable.channel, channel),
          eq(notificationPreferencesTable.eventType, eventType),
        ),
      );
  } else {
    await db.insert(notificationPreferencesTable).values({
      storeId,
      channel,
      eventType,
      enabled,
    });
  }
}
