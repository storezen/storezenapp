import { and, eq, sql } from "drizzle-orm";
import { pool, db, cmsPagesTable, cmsPageBlocksTable, cmsRevisionsTable } from "../db";
import type { CmsLayout } from "../db/schema";
import { randomUUID } from "node:crypto";

export async function listCmsPages(storeId: string) {
  return db
    .select()
    .from(cmsPagesTable)
    .where(eq(cmsPagesTable.storeId, storeId))
    .orderBy(sql`${cmsPagesTable.updatedAt} desc`);
}

export async function findCmsPageById(pageId: string) {
  const [page] = await db
    .select()
    .from(cmsPagesTable)
    .where(eq(cmsPagesTable.id, pageId))
    .limit(1);
  return page ?? null;
}

export async function findCmsPageBySlug(storeId: string, slug: string) {
  const [page] = await db
    .select()
    .from(cmsPagesTable)
    .where(and(eq(cmsPagesTable.storeId, storeId), eq(cmsPagesTable.slug, slug)))
    .limit(1);
  return page ?? null;
}

export async function findPublishedPageBySlug(storeId: string, slug: string) {
  const [page] = await db
    .select()
    .from(cmsPagesTable)
    .where(and(
      eq(cmsPagesTable.storeId, storeId),
      eq(cmsPagesTable.slug, slug),
      eq(cmsPagesTable.isPublished, true),
    ))
    .limit(1);
  return page ?? null;
}

export async function listPagesByStore(
  storeId: string,
  opts: { includeUnpublished?: boolean } = {},
) {
  const whereClause = opts.includeUnpublished
    ? eq(cmsPagesTable.storeId, storeId)
    : and(eq(cmsPagesTable.storeId, storeId), eq(cmsPagesTable.isPublished, true));
  return db
    .select()
    .from(cmsPagesTable)
    .where(whereClause)
    .orderBy(sql`${cmsPagesTable.updatedAt} desc`);
}

export async function createCmsPage(data: {
  storeId: string;
  title: string;
  slug: string;
  kind: string;
  layout?: CmsLayout;
}) {
  const { rows } = await pool.query(
    "INSERT INTO cms_pages (id, store_id, title, slug, kind, layout, is_published) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *",
    [randomUUID(), data.storeId, data.title, data.slug, data.kind, JSON.stringify(data.layout ?? []), false],
  );
  return rows[0];
}

export async function updateCmsPage(
  pageId: string,
  data: Partial<{
    title: string;
    slug: string;
    kind: string;
    layout: unknown[];
    isPublished: boolean;
    publishAt: Date | null;
    seoTitle: string | null;
    seoDescription: string | null;
    seoImage: string | null;
    customHead: string | null;
  }>,
) {
  const colMap: Record<string, string> = {
    title: "title",
    slug: "slug",
    kind: "kind",
    layout: "layout",
    isPublished: "is_published",
    publishAt: "publish_at",
    seoTitle: "seo_title",
    seoDescription: "seo_description",
    seoImage: "seo_image",
    customHead: "custom_head",
  };
  const entries = Object.entries(data).filter(([_, v]) => v !== undefined) as [string, unknown][];
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  for (const [key, value] of entries) {
    const col = colMap[key];
    if (!col) continue;
    setClauses.push(`${col} = $${idx++}`);
    values.push(key === "layout" ? JSON.stringify(value) : value);
  }
  if (setClauses.length === 0) {
    const { rows } = await pool.query("SELECT * FROM cms_pages WHERE id = $1 LIMIT 1", [pageId]);
    return rows[0] ?? null;
  }
  setClauses.push(`updated_at = $${idx++}`);
  values.push(new Date());
  values.push(pageId);
  const { rows } = await pool.query(
    `UPDATE cms_pages SET ${setClauses.join(", ")} WHERE id = $${idx} RETURNING *`,
    values,
  );
  return rows[0] ?? null;
}

export async function deleteCmsPage(pageId: string) {
  await pool.query("DELETE FROM cms_pages WHERE id = $1", [pageId]);
}

export async function publishCmsPage(pageId: string) {
  const { rows } = await pool.query(
    "UPDATE cms_pages SET is_published = $1, updated_at = $2 WHERE id = $3 RETURNING *",
    [true, new Date(), pageId],
  );
  return rows[0] ?? null;
}

export async function saveCmsRevision(
  pageId: string,
  layout: CmsLayout,
  type: "autosave" | "draft" | "published" = "autosave",
) {
  const { rows } = await pool.query(
    "INSERT INTO cms_revisions (id, page_id, layout_snapshot, type) VALUES ($1, $2, $3, $4) RETURNING *",
    [randomUUID(), pageId, JSON.stringify(layout), type],
  );
  return rows[0];
}

export async function listCmsRevisions(pageId: string, limit = 20) {
  return db
    .select()
    .from(cmsRevisionsTable)
    .where(eq(cmsRevisionsTable.pageId, pageId))
    .orderBy(sql`${cmsRevisionsTable.createdAt} desc`)
    .limit(limit);
}

export async function listCmsSnippets(storeId: string) {
  return db
    .select()
    .from(cmsPagesTable)
    .where(eq(cmsPagesTable.storeId, storeId));
}

export async function listCmsTemplates(storeId: string) {
  return db
    .select()
    .from(cmsPagesTable)
    .where(eq(cmsPagesTable.storeId, storeId));
}

export async function findCmsRevisionById(revisionId: string) {
  const [rev] = await db
    .select()
    .from(cmsRevisionsTable)
    .where(eq(cmsRevisionsTable.id, revisionId))
    .limit(1);
  return rev ?? null;
}

export async function restoreCmsRevision(revisionId: string) {
  const revision = await findCmsRevisionById(revisionId);
  if (!revision) return null;
  const { rows } = await pool.query(
    "UPDATE cms_pages SET layout = $1, updated_at = $2 WHERE id = $3 RETURNING *",
    [JSON.stringify(revision.layoutSnapshot), new Date(), revision.pageId],
  );
  return rows[0] ?? null;
}

export const cmsRepository = {
  listCmsPages,
  findCmsPageById,
  findCmsPageBySlug,
  createCmsPage,
  updateCmsPage,
  deleteCmsPage,
  publishCmsPage,
  saveCmsRevision,
  listCmsRevisions,
  findPublishedPageBySlug,
  listPagesByStore,
  findCmsRevisionById,
  restoreCmsRevision,
};
