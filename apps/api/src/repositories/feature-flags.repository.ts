import { db } from "../db";
import { sql } from "drizzle-orm";

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string | null;
  enabled: boolean;
  category: string | null;
  rolloutPercent: number | null;
  metadata: unknown;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export async function listFeatureFlags(): Promise<FeatureFlag[]> {
  const result = await db.execute(sql`SELECT * FROM feature_flags ORDER BY category, name`);
  return (result.rows ?? []) as FeatureFlag[];
}

export async function getFeatureFlagById(id: string): Promise<FeatureFlag | null> {
  const result = await db.execute(sql`SELECT * FROM feature_flags WHERE id = ${id} LIMIT 1`);
  return (result.rows?.[0] ?? null) as FeatureFlag | null;
}

export async function getFeatureFlagByKey(key: string): Promise<FeatureFlag | null> {
  const result = await db.execute(sql`SELECT * FROM feature_flags WHERE key = ${key} LIMIT 1`);
  return (result.rows?.[0] ?? null) as FeatureFlag | null;
}

export async function createFeatureFlag(data: {
  key: string;
  name: string;
  description?: string | null;
  enabled?: boolean;
  category?: string;
  rolloutPercent?: number;
}): Promise<FeatureFlag> {
  const result = await db.execute(sql`
    INSERT INTO feature_flags (key, name, description, enabled, category, rollout_percent)
    VALUES (${data.key}, ${data.name}, ${data.description ?? null}, ${data.enabled ?? false}, ${data.category ?? "general"}, ${data.rolloutPercent ?? 0})
    RETURNING *
  `);
  return (result.rows?.[0] ?? null) as FeatureFlag;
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
): Promise<FeatureFlag | null> {
  const pairs: any[] = [];
  if (data.name !== undefined) { pairs.push(sql`name = ${data.name}`); }
  if (data.description !== undefined) { pairs.push(sql`description = ${data.description}`); }
  if (data.enabled !== undefined) { pairs.push(sql`enabled = ${data.enabled}`); }
  if (data.category !== undefined) { pairs.push(sql`category = ${data.category}`); }
  if (data.rolloutPercent !== undefined) { pairs.push(sql`rollout_percent = ${data.rolloutPercent}`); }
  pairs.push(sql`updated_at = now()`);
  const result = await db.execute(sql`
    UPDATE feature_flags SET ${sql.join(pairs, sql`, `)} WHERE id = ${id} RETURNING *
  `);
  return (result.rows?.[0] ?? null) as FeatureFlag | null;
}

export async function deleteFeatureFlag(id: string): Promise<void> {
  await db.execute(sql`DELETE FROM feature_flags WHERE id = ${id}`);
}

export async function upsertFeatureFlags(flags: Array<{
  key: string;
  name: string;
  description?: string;
  enabled?: boolean;
  category?: string;
  rolloutPercent?: number;
}>): Promise<void> {
  for (const flag of flags) {
    const existing = await getFeatureFlagByKey(flag.key);
    if (!existing) {
      await createFeatureFlag(flag);
    }
  }
}
