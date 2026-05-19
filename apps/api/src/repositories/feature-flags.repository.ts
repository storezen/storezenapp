import { db } from "../db";
import { featureFlagsTable } from "../db/schema";
import { eq, asc } from "drizzle-orm";

export type FeatureFlag = typeof featureFlagsTable.$inferSelect;

export async function listFeatureFlags() {
  return db
    .select()
    .from(featureFlagsTable)
    .orderBy(asc(featureFlagsTable.category), asc(featureFlagsTable.name));
}

export async function getFeatureFlagById(id: string) {
  const [row] = await db
    .select()
    .from(featureFlagsTable)
    .where(eq(featureFlagsTable.id, id))
    .limit(1);
  return row ?? null;
}

export async function getFeatureFlagByKey(key: string) {
  const [row] = await db
    .select()
    .from(featureFlagsTable)
    .where(eq(featureFlagsTable.key, key))
    .limit(1);
  return row ?? null;
}

export async function createFeatureFlag(data: {
  key: string;
  name: string;
  description?: string;
  enabled?: boolean;
  category?: string;
  rolloutPercent?: number;
}) {
  const [row] = await db
    .insert(featureFlagsTable)
    .values({
      key: data.key,
      name: data.name,
      description: data.description ?? null,
      enabled: data.enabled ?? false,
      category: data.category ?? "general",
      rolloutPercent: data.rolloutPercent ?? 0,
    })
    .returning();
  return row;
}

export async function updateFeatureFlag(
  id: string,
  data: {
    name?: string;
    description?: string;
    enabled?: boolean;
    category?: string;
    rolloutPercent?: number;
  },
) {
  const [row] = await db
    .update(featureFlagsTable)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(featureFlagsTable.id, id))
    .returning();
  return row ?? null;
}

export async function deleteFeatureFlag(id: string) {
  await db.delete(featureFlagsTable).where(eq(featureFlagsTable.id, id));
}

export async function upsertFeatureFlags(flags: Array<{
  key: string;
  name: string;
  description?: string;
  enabled?: boolean;
  category?: string;
  rolloutPercent?: number;
}>) {
  for (const flag of flags) {
    const existing = await getFeatureFlagByKey(flag.key);
    if (!existing) {
      await createFeatureFlag(flag);
    }
  }
}