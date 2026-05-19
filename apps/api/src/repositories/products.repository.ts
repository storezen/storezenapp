import { and, asc, desc, eq, ilike, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db, productsTable, storesTable, pool } from "../db";
import { getCollectionByIdForStore, getProductIdsInCollection } from "./store-collections.repository";

type PublicFilter = {
  storeSlug: string;
  category?: string;
  q?: string;
  sort?: string;
  collectionId?: string;
  /** Max rows returned (default 200, max applied in service/validator). */
  limit?: number;
  /** Cursor: product ID to start after (exclusive). */
  cursor?: string;
};

type PrivateFilter = {
  storeId: string;
  category?: string;
  q?: string;
  status?: "active" | "inactive";
  /** active = published, draft = isDraft true, all = any */
  publishStatus?: "active" | "draft" | "all";
  collectionId?: string;
  stock?: "in_stock" | "out" | "low" | "all";
};

export async function findStoreBySlug(slug: string) {
  const [store] = await db
    .select()
    .from(storesTable)
    .where(and(eq(storesTable.slug, slug), eq(storesTable.isActive, true)))
    .limit(1);
  return store ?? null;
}

function sortPublicRows<T extends { id: string; name: string; price: string; createdAt: Date | null }>(
  rows: T[],
  sort: string | undefined,
): T[] {
  const copy = [...rows];
  if (sort === "price_asc") copy.sort((a, b) => Number(a.price) - Number(b.price));
  else if (sort === "price_desc") copy.sort((a, b) => Number(b.price) - Number(a.price));
  else if (sort === "name_asc") copy.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "name_desc") copy.sort((a, b) => b.name.localeCompare(a.name));
  else
    copy.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  return copy;
}

export async function listPublicProducts(filter: PublicFilter) {
  const store = await findStoreBySlug(filter.storeSlug);
  if (!store) return { products: [], nextCursor: null };

  const maxRows = Math.min(filter.limit ?? 200, 200);

  let productIds: string[] | null = null;
  if (filter.collectionId) {
    const col = await getCollectionByIdForStore(filter.collectionId, store.id);
    if (!col || !col.isActive) return { products: [], nextCursor: null };
    const ids = await getProductIdsInCollection(filter.collectionId, store.id);
    if (ids === null) return { products: [], nextCursor: null };
    if (ids.length === 0) return { products: [], nextCursor: null };
    const cap = col.maxProducts;
    productIds = cap != null && cap > 0 ? ids.slice(0, cap) : ids;
  }

  let orderBy = desc(productsTable.createdAt);
  if (filter.sort === "price_asc") orderBy = asc(productsTable.price);
  if (filter.sort === "price_desc") orderBy = desc(productsTable.price);
  if (filter.sort === "name_asc") orderBy = asc(productsTable.name);
  if (filter.sort === "name_desc") orderBy = desc(productsTable.name);

  const now = new Date();
  const publishedWhere = and(
    eq(productsTable.isActive, true),
    or(eq(productsTable.isDraft, false), isNull(productsTable.isDraft)),
    or(sql`${productsTable.publishAt} is null`, lte(productsTable.publishAt, now)),
  );

  const baseWhere = and(
    eq(productsTable.storeId, store.id),
    publishedWhere,
    productIds ? inArray(productsTable.id, productIds) : undefined,
    filter.category ? eq(productsTable.category, filter.category) : undefined,
    filter.q
      ? or(
          ilike(productsTable.name, `%${filter.q}%`),
          ilike(productsTable.description, `%${filter.q}%`),
          ilike(productsTable.category, `%${filter.q}%`),
        )
      : undefined,
  );

  if (productIds && productIds.length > 0) {
    const rows = await db.select().from(productsTable).where(baseWhere);
    const orderMap = new Map(productIds.map((id, i) => [id, i]));
    let out = [...rows].sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
    if (filter.sort && filter.sort !== "newest") {
      out = sortPublicRows(out, filter.sort);
    }
    let startIdx = filter.cursor ? (out.findIndex((p) => p.id === filter.cursor) + 1) : 0;
    if (startIdx < 0) startIdx = 0;
    const slice = out.slice(startIdx, startIdx + maxRows);
    const nextCursor = slice.length === maxRows && startIdx + maxRows < out.length ? slice[slice.length - 1]!.id : null;
    return { products: slice, nextCursor };
  }

  const take = maxRows + 1;
  let cursorWhere;
  if (filter.cursor) {
    const sortDir = filter.sort === "price_asc" || filter.sort === "name_asc" ? "asc" : "desc";
    if (sortDir === "desc") {
      cursorWhere = filter.sort === "price_desc"
        ? sql`(${productsTable.price}, ${productsTable.id}) < (select ${productsTable.price}, ${productsTable.id} from ${productsTable} where ${productsTable.id} = ${filter.cursor}::uuid)`
        : filter.sort === "name_desc"
          ? sql`(${productsTable.name}, ${productsTable.id}) < (select ${productsTable.name}, ${productsTable.id} from ${productsTable} where ${productsTable.id} = ${filter.cursor}::uuid)`
          : sql`(${productsTable.createdAt}, ${productsTable.id}) < (select ${productsTable.createdAt}, ${productsTable.id} from ${productsTable} where ${productsTable.id} = ${filter.cursor}::uuid)`;
    } else {
      cursorWhere = filter.sort === "price_asc"
        ? sql`(${productsTable.price}, ${productsTable.id}) > (select ${productsTable.price}, ${productsTable.id} from ${productsTable} where ${productsTable.id} = ${filter.cursor}::uuid)`
        : sql`(${productsTable.name}, ${productsTable.id}) > (select ${productsTable.name}, ${productsTable.id} from ${productsTable} where ${productsTable.id} = ${filter.cursor}::uuid)`;
    }
  }
  const rows = await db
    .select()
    .from(productsTable)
    .where(and(baseWhere, cursorWhere))
    .orderBy(orderBy)
    .limit(take);
  const hasMore = rows.length === take;
  if (hasMore) rows.pop();
  const nextCursor = hasMore ? rows[rows.length - 1]!.id : null;
  return { products: rows, nextCursor };
}

export async function findPublicProductBySlug(storeSlug: string, slug: string) {
  const store = await findStoreBySlug(storeSlug);
  if (!store) return null;

  const [product] = await db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.storeId, store.id),
        or(eq(productsTable.isDraft, false), isNull(productsTable.isDraft)),
        eq(productsTable.isActive, true),
        or(eq(productsTable.slug, slug), eq(productsTable.id, slug)),
      ),
    )
    .limit(1);

  return product ?? null;
}

export async function listStoreProducts(filter: PrivateFilter & { page?: number; pageSize?: number }) {
  let inCollectionIds: string[] | undefined;
  if (filter.collectionId) {
    const col = await getCollectionByIdForStore(filter.collectionId, filter.storeId);
    if (!col) inCollectionIds = [];
    else {
      const ids = await getProductIdsInCollection(filter.collectionId, filter.storeId, false);
      inCollectionIds = ids === null ? [] : ids;
    }
  }
  if (inCollectionIds && inCollectionIds.length === 0) {
    return { items: [], total: 0 };
  }
  const conditions = and(
    eq(productsTable.storeId, filter.storeId),
    inCollectionIds ? inArray(productsTable.id, inCollectionIds) : undefined,
    filter.category ? eq(productsTable.category, filter.category) : undefined,
    filter.status ? eq(productsTable.isActive, filter.status === "active") : undefined,
    filter.publishStatus === "draft"
      ? eq(productsTable.isDraft, true)
      : filter.publishStatus === "active"
        ? or(eq(productsTable.isDraft, false), isNull(productsTable.isDraft))
        : undefined,
    filter.stock === "out"
      ? or(eq(productsTable.stock, 0), isNull(productsTable.stock))
      : filter.stock === "in_stock"
        ? sql`coalesce(${productsTable.stock}, 0) > 0`
        : filter.stock === "low"
          ? sql`coalesce(${productsTable.stock}, 0) > 0 and coalesce(${productsTable.stock}, 0) <= coalesce(${productsTable.lowStockThreshold}, 5)`
          : undefined,
    filter.q
      ? or(
          ilike(productsTable.name, `%${filter.q}%`),
          ilike(productsTable.description, `%${filter.q}%`),
          ilike(productsTable.category, `%${filter.q}%`),
          ilike(productsTable.sku, `%${filter.q}%`),
        )
      : undefined,
  );

  const page = filter.page ?? 1;
  const pageSize = filter.pageSize ?? 50;
  const offset = (page - 1) * pageSize;

  const [items, countResult] = await Promise.all([
    db.select().from(productsTable).where(conditions).orderBy(desc(productsTable.createdAt)).limit(pageSize).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(productsTable).where(conditions),
  ]);

  return { items, total: countResult[0]?.count ?? 0 };
}

export async function listStoreProductsPaginated(params: {
  storeId: string;
  category?: string;
  q?: string;
  status?: "active" | "inactive";
  publishStatus?: "active" | "draft" | "all";
  collectionId?: string;
  stock?: "in_stock" | "out" | "low" | "all";
  limit?: number;
  cursor?: string;
}) {
  const { cursor, limit = 20, ...rest } = params;
  const take = limit + 1;
  const rows = await db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.storeId, rest.storeId),
        cursor
          ? sql`(${productsTable.createdAt}, ${productsTable.id}) < (select ${productsTable.createdAt}, ${productsTable.id} from ${productsTable} where ${productsTable.id} = ${cursor}::uuid)`
          : undefined,
        rest.category ? eq(productsTable.category, rest.category) : undefined,
        rest.status ? eq(productsTable.isActive, rest.status === "active") : undefined,
        rest.publishStatus === "draft"
          ? eq(productsTable.isDraft, true)
          : rest.publishStatus === "active"
            ? or(eq(productsTable.isDraft, false), isNull(productsTable.isDraft))
            : undefined,
        rest.stock === "out"
          ? or(eq(productsTable.stock, 0), isNull(productsTable.stock))
          : rest.stock === "in_stock"
            ? sql`coalesce(${productsTable.stock}, 0) > 0`
            : rest.stock === "low"
              ? sql`coalesce(${productsTable.stock}, 0) > 0 and coalesce(${productsTable.stock}, 0) <= coalesce(${productsTable.lowStockThreshold}, 5)`
              : undefined,
        rest.q
          ? or(
              ilike(productsTable.name, `%${rest.q}%`),
              ilike(productsTable.description, `%${rest.q}%`),
              ilike(productsTable.category, `%${rest.q}%`),
              ilike(productsTable.sku, `%${rest.q}%`),
            )
          : undefined,
      ),
    )
    .orderBy(desc(productsTable.createdAt))
    .limit(take);
  const hasMore = rows.length === take;
  if (hasMore) rows.pop();
  const nextCursor = hasMore ? rows[rows.length - 1]!.id : null;
  return {
    products: rows,
    nextCursor,
    total: hasMore ? -1 : rows.length,
    hasMore,
  };
}

export async function findProductById(id: string) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id)).limit(1);
  return product ?? null;
}

const productColMap: Record<string, string> = {
  id: "id",
  storeId: "store_id",
  name: "name",
  slug: "slug",
  description: "description",
  price: "price",
  salePrice: "sale_price",
  costPrice: "cost_price",
  stock: "stock",
  lowStockThreshold: "low_stock_threshold",
  images: "images",
  variants: "variants",
  urduDescription: "urdu_description",
  tiktokCaption: "tiktok_caption",
  whatsappText: "whatsapp_text",
  metaTitle: "meta_title",
  metaDesc: "meta_desc",
  category: "category",
  tags: "tags",
  isActive: "is_active",
  isFeatured: "is_featured",
  isDraft: "is_draft",
  vendor: "vendor",
  productType: "product_type",
  sku: "sku",
  barcode: "barcode",
  trackInventory: "track_inventory",
  sortOrder: "sort_order",
  publishAt: "publish_at",
  createdAt: "created_at",
};

const jsonbCols = new Set(["images", "variants", "tags"]);

export async function createProduct(data: typeof productsTable.$inferInsert) {
  const cols: string[] = [];
  const vals: any[] = [];
  const pads: string[] = [];
  let i = 0;
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    const col = productColMap[k];
    if (!col) continue;
    cols.push(`"${col}"`);
    vals.push(jsonbCols.has(k) && typeof v === "object" ? JSON.stringify(v) : v);
    pads.push(`$${++i}`);
  }
  const raw = await pool.query(
    `INSERT INTO "products" (${cols.join(", ")}) VALUES (${pads.join(", ")}) RETURNING *`,
    vals,
  );
  return raw.rows?.[0] as typeof productsTable.$inferSelect;
}

export async function updateProduct(id: string, data: Partial<typeof productsTable.$inferInsert>) {
  const pairs: any[] = [];
  if (data.name !== undefined) pairs.push(sql`"name" = ${data.name}`);
  if (data.slug !== undefined) pairs.push(sql`"slug" = ${data.slug}`);
  if (data.description !== undefined) pairs.push(sql`"description" = ${data.description}`);
  if (data.price !== undefined) pairs.push(sql`"price" = ${data.price}`);
  if (data.salePrice !== undefined) pairs.push(sql`"sale_price" = ${data.salePrice}`);
  if (data.costPrice !== undefined) pairs.push(sql`"cost_price" = ${data.costPrice}`);
  if (data.stock !== undefined) pairs.push(sql`"stock" = ${data.stock}`);
  if (data.lowStockThreshold !== undefined) pairs.push(sql`"low_stock_threshold" = ${data.lowStockThreshold}`);
  if (data.images !== undefined) pairs.push(sql`"images" = CAST(${JSON.stringify(data.images)} AS jsonb)`);
  if (data.variants !== undefined) pairs.push(sql`"variants" = CAST(${JSON.stringify(data.variants)} AS jsonb)`);
  if (data.category !== undefined) pairs.push(sql`"category" = ${data.category}`);
  if (data.tags !== undefined) pairs.push(sql`"tags" = CAST(${JSON.stringify(data.tags)} AS jsonb)`);
  if (data.isActive !== undefined) pairs.push(sql`"is_active" = ${data.isActive}`);
  if (data.isFeatured !== undefined) pairs.push(sql`"is_featured" = ${data.isFeatured}`);
  if (data.isDraft !== undefined) pairs.push(sql`"is_draft" = ${data.isDraft}`);
  if (data.vendor !== undefined) pairs.push(sql`"vendor" = ${data.vendor}`);
  if (data.sku !== undefined) pairs.push(sql`"sku" = ${data.sku}`);
  if (data.barcode !== undefined) pairs.push(sql`"barcode" = ${data.barcode}`);
  if (data.trackInventory !== undefined) pairs.push(sql`"track_inventory" = ${data.trackInventory}`);
  if (data.sortOrder !== undefined) pairs.push(sql`"sort_order" = ${data.sortOrder}`);
  if (data.publishAt !== undefined) pairs.push(sql`"publish_at" = ${data.publishAt}`);
  if (data.urduDescription !== undefined) pairs.push(sql`"urdu_description" = ${data.urduDescription}`);
  if (data.tiktokCaption !== undefined) pairs.push(sql`"tiktok_caption" = ${data.tiktokCaption}`);
  if (data.whatsappText !== undefined) pairs.push(sql`"whatsapp_text" = ${data.whatsappText}`);
  if (data.metaTitle !== undefined) pairs.push(sql`"meta_title" = ${data.metaTitle}`);
  if (data.metaDesc !== undefined) pairs.push(sql`"meta_desc" = ${data.metaDesc}`);
  pairs.push(sql`"created_at" = COALESCE("created_at", now())`);
  const raw = await db.execute(sql`
    UPDATE "products" SET ${sql.join(pairs, sql`, `)} WHERE "id" = ${id} RETURNING *
  `);
  return (raw.rows?.[0] ?? null) as typeof productsTable.$inferSelect | null;
}

export async function deleteProduct(id: string) {
  const raw = await db.execute(sql`DELETE FROM "products" WHERE "id" = ${id} RETURNING *`);
  return (raw.rows?.[0] ?? null) as typeof productsTable.$inferSelect | null;
}

export async function listLowStockProducts(storeId: string, threshold?: number) {
  return db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.storeId, storeId),
        sql`coalesce(${productsTable.stock}, 0) > 0 and coalesce(${productsTable.stock}, 0) <= coalesce(${productsTable.lowStockThreshold}, ${threshold ?? 5})`,
      ),
    )
    .orderBy(asc(productsTable.stock));
}

export async function listOutOfStockProducts(storeId: string) {
  return db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.storeId, storeId),
        or(eq(productsTable.stock, 0), isNull(productsTable.stock)),
      ),
    )
    .orderBy(desc(productsTable.createdAt));
}

export async function listTopProductsByStock(storeId: string, limit = 10) {
  return db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.storeId, storeId), sql`coalesce(${productsTable.stock}, 0) > 0`))
    .orderBy(desc(productsTable.stock))
    .limit(limit);
}

// Admin: List all products across all stores
export async function listAllProductsAdmin(params: { limit?: number; search?: string; status?: "active" | "draft" | "all" }) {
  const { limit = 100, search, status } = params;

  let query = db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      price: productsTable.price,
      salePrice: productsTable.salePrice,
      stock: productsTable.stock,
      category: productsTable.category,
      isActive: productsTable.isActive,
      isDraft: productsTable.isDraft,
      images: productsTable.images,
      tags: productsTable.tags,
      sku: productsTable.sku,
      lowStockThreshold: productsTable.lowStockThreshold,
      createdAt: productsTable.createdAt,
      storeId: productsTable.storeId,
    })
    .from(productsTable);

  // Apply filters
  const conditions = [];
  if (search) {
    conditions.push(or(
      ilike(productsTable.name, `%${search}%`),
      ilike(productsTable.sku, `%${search}%`),
      ilike(productsTable.category, `%${search}%`),
    ));
  }
  if (status === "active") {
    conditions.push(eq(productsTable.isActive, true), eq(productsTable.isDraft, false));
  } else if (status === "draft") {
    conditions.push(eq(productsTable.isDraft, true));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as typeof query;
  }

  return query.orderBy(desc(productsTable.createdAt)).limit(limit);
}
