import { db, pool } from "../db";
import { mediaTable } from "../db/schema";
import { eq, and, desc, ilike, sql } from "drizzle-orm";

export type MediaEntry = typeof mediaTable.$inferSelect;

export async function createMediaEntry(data: {
  storeId: string;
  userId: string;
  url: string;
  publicId?: string | null;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  width?: number | null;
  height?: number | null;
  folder?: string | null;
}) {
  const result = await pool.query(
    `INSERT INTO "media" ("store_id", "user_id", "url", "public_id", "filename", "original_name", "mime_type", "size", "width", "height", "folder") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
    [data.storeId, data.userId, data.url, data.publicId ?? null, data.filename, data.originalName, data.mimeType, data.size, data.width ?? null, data.height ?? null, data.folder ?? null],
  );
  return result.rows[0];
}

export async function getMediaByStore(storeId: string, opts?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  const page = opts?.page ?? 1;
  const limit = opts?.limit ?? 20;
  const offset = (page - 1) * limit;

  const where = opts?.search
    ? and(eq(mediaTable.storeId, storeId), ilike(mediaTable.originalName, `%${opts.search}%`))
    : eq(mediaTable.storeId, storeId);

  const items = await db
    .select()
    .from(mediaTable)
    .where(where)
    .orderBy(desc(mediaTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(mediaTable)
    .where(where);

  return { items, total: Number(count) };
}

export async function getMediaById(id: string) {
  const [row] = await db
    .select()
    .from(mediaTable)
    .where(eq(mediaTable.id, id))
    .limit(1);
  return row ?? null;
}

export async function deleteMedia(id: string, storeId: string) {
  await pool.query(
    `DELETE FROM "media" WHERE "id" = $1 AND "store_id" = $2`,
    [id, storeId],
  );
}

export async function bulkDeleteMedia(ids: string[], storeId: string) {
  await pool.query(
    `DELETE FROM "media" WHERE "id" = ANY($1) AND "store_id" = $2`,
    [ids, storeId],
  );
}