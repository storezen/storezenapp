import { db } from "../db";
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
  const [row] = await db.insert(mediaTable).values({
    storeId: data.storeId,
    userId: data.userId,
    url: data.url,
    publicId: data.publicId ?? null,
    filename: data.filename,
    originalName: data.originalName,
    mimeType: data.mimeType,
    size: data.size,
    width: data.width ?? null,
    height: data.height ?? null,
    folder: data.folder ?? null,
  }).returning();
  return row;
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
  await db.delete(mediaTable).where(and(eq(mediaTable.id, id), eq(mediaTable.storeId, storeId)));
}

export async function bulkDeleteMedia(ids: string[], storeId: string) {
  await db.delete(mediaTable).where(
    and(
      sql`${mediaTable.id} = ANY(${ids})`,
      eq(mediaTable.storeId, storeId),
    ),
  );
}