import { and, asc, desc, eq, inArray, isNull, or } from "drizzle-orm";
import {
  db,
  pool,
  productsTable,
  storeCollectionProductsTable,
  storeCollectionRulesTable,
  storeCollectionsTable,
  storesTable,
} from "../db";
import { productMatchesRules, type CollectionRule } from "./smart-collection";

function snakeCase(str: string) {
  return str.replace(/([A-Z])/g, "_$1").toLowerCase();
}

export async function listCollectionsByStoreId(storeId: string) {
  return db
    .select()
    .from(storeCollectionsTable)
    .where(eq(storeCollectionsTable.storeId, storeId))
    .orderBy(asc(storeCollectionsTable.sortOrder), asc(storeCollectionsTable.name));
}

export async function getCollectionByIdForStore(id: string, storeId: string) {
  const [row] = await db
    .select()
    .from(storeCollectionsTable)
    .where(and(eq(storeCollectionsTable.id, id), eq(storeCollectionsTable.storeId, storeId)))
    .limit(1);
  return row ?? null;
}

export async function insertCollection(data: typeof storeCollectionsTable.$inferInsert) {
  const entries = Object.entries(data).filter(([, v]) => v !== undefined);
  const cols = entries.map(([k]) => snakeCase(k));
  const values = entries.map(([, v]) => (typeof v === "object" && v !== null ? JSON.stringify(v) : v));
  const params = values.map((_, i) => `$${i + 1}`);
  const { rows } = await pool.query(
    `INSERT INTO store_collections (${cols.join(", ")}) VALUES (${params.join(", ")}) RETURNING *`,
    values,
  );
  return rows[0] ?? null;
}

export async function updateCollection(
  id: string,
  storeId: string,
  patch: Partial<typeof storeCollectionsTable.$inferInsert>,
) {
  const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
  const setClauses = entries.map(([k], i) => `${snakeCase(k)} = $${i + 1}`);
  const values = entries.map(([, v]) => (typeof v === "object" && v !== null ? JSON.stringify(v) : v));
  const { rows } = await pool.query(
    `UPDATE store_collections SET ${setClauses.join(", ")} WHERE id = $${values.length + 1} AND store_id = $${values.length + 2} RETURNING *`,
    [...values, id, storeId],
  );
  return rows[0] ?? null;
}

export async function deleteCollection(id: string, storeId: string) {
  const { rows } = await pool.query(
    "DELETE FROM store_collections WHERE id = $1 AND store_id = $2 RETURNING *",
    [id, storeId],
  );
  return rows[0] ?? null;
}

export async function listRulesByCollectionId(collectionId: string): Promise<CollectionRule[]> {
  return db.select().from(storeCollectionRulesTable).where(eq(storeCollectionRulesTable.collectionId, collectionId));
}

export async function replaceCollectionRules(
  collectionId: string,
  rules: { field: string; operator: string; value: string }[],
) {
  await pool.query("DELETE FROM store_collection_rules WHERE collection_id = $1", [collectionId]);
  if (rules.length === 0) return;
  const values = rules.flatMap((r) => [collectionId, r.field, r.operator, r.value]);
  const placeholders = rules.map(
    (_, i) => `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`,
  ).join(", ");
  await pool.query(
    `INSERT INTO store_collection_rules (collection_id, field, operator, value) VALUES ${placeholders}`,
    values,
  );
}

function isLiveOnStore(p: { isActive: boolean | null; isDraft: boolean | null }) {
  if (p.isActive === false) return false;
  if (p.isDraft === true) return false;
  return true;
}

export async function setCollectionProducts(
  collectionId: string,
  productIds: string[],
  storeId: string,
) {
  const col = await getCollectionByIdForStore(collectionId, storeId);
  if (!col) throw new Error("NotFound");
  if (col.collectionKind === "smart") {
    const err = new Error("SmartCollectionReadOnly");
    throw err;
  }
  const valid = await db
    .select({ id: productsTable.id })
    .from(productsTable)
    .where(and(eq(productsTable.storeId, storeId), inArray(productsTable.id, productIds)));
  const idSet = new Set(valid.map((r) => r.id));
  const ordered = productIds.filter((id) => idSet.has(id));
  await pool.query("DELETE FROM store_collection_products WHERE collection_id = $1", [collectionId]);
  if (ordered.length === 0) return 0;
  const values = ordered.flatMap((productId, i) => [collectionId, productId, i]);
  const placeholders = ordered.map(
    (_, i) => `($${i * 3 + 1}, $${i * 3 + 2}, $${i * 3 + 3})`,
  ).join(", ");
  await pool.query(
    `INSERT INTO store_collection_products (collection_id, product_id, sort_order) VALUES ${placeholders}`,
    values,
  );
  return ordered.length;
}

export async function getProductIdsInCollection(
  collectionId: string,
  storeId: string,
  /**
   * When true (default), smart collections only return products that are published on the storefront.
   * When false, match rules against all store products (for admin preview counts).
   */
  storefrontOnly = true,
) {
  const col = await getCollectionByIdForStore(collectionId, storeId);
  if (!col) return null;
  if (col.collectionKind === "smart") {
    const rules = await listRulesByCollectionId(collectionId);
    if (rules.length === 0) return [];
    const prods = await db
      .select()
      .from(productsTable)
      .where(
        and(
          eq(productsTable.storeId, storeId),
          storefrontOnly
            ? and(
                eq(productsTable.isActive, true),
                or(eq(productsTable.isDraft, false), isNull(productsTable.isDraft)),
              )
            : undefined,
        ),
      )
      .limit(1000);
    const matching = prods
      .filter((p) => {
        if (storefrontOnly && !isLiveOnStore(p)) return false;
        return productMatchesRules(
          {
            price: p.price,
            category: p.category,
            productType: p.productType,
            tags: p.tags,
            isActive: p.isActive,
            isDraft: p.isDraft,
          },
          rules,
        );
      })
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
    let ids = matching.map((p) => p.id);
    const cap = col.maxProducts;
    if (cap != null && cap > 0) ids = ids.slice(0, cap);
    return ids;
  }
  const rows = await db
    .select({ productId: storeCollectionProductsTable.productId })
    .from(storeCollectionProductsTable)
    .where(eq(storeCollectionProductsTable.collectionId, collectionId))
    .orderBy(asc(storeCollectionProductsTable.sortOrder));
  return rows.map((r) => r.productId);
}

/** Replace all manual collection links for a product in one request. */
export async function setProductCollectionsForProduct(
  productId: string,
  storeId: string,
  collectionIds: string[],
) {
  const [product] = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)))
    .limit(1);
  if (!product) return null;

  for (const cid of collectionIds) {
    const c = await getCollectionByIdForStore(cid, storeId);
    if (!c) throw new Error("CollectionNotFound");
    if (c.collectionKind === "smart") {
      const err = new Error("CannotAssignSmartCollection");
      throw err;
    }
  }

  const manualList = await db
    .select({ id: storeCollectionsTable.id })
    .from(storeCollectionsTable)
    .where(
      and(eq(storeCollectionsTable.storeId, storeId), eq(storeCollectionsTable.collectionKind, "manual")),
    );
  const manualIds = manualList.map((m) => m.id);
  if (manualIds.length > 0) {
    const params = [productId, ...manualIds];
    const placeholders = manualIds.map((_, i) => `$${i + 2}`).join(", ");
    await pool.query(
      `DELETE FROM store_collection_products WHERE product_id = $1 AND collection_id IN (${placeholders})`,
      params,
    );
  }
  for (const cid of collectionIds) {
    const nextOrder = await db
      .select({ n: storeCollectionProductsTable.sortOrder })
      .from(storeCollectionProductsTable)
      .where(eq(storeCollectionProductsTable.collectionId, cid))
      .orderBy(desc(storeCollectionProductsTable.sortOrder))
      .limit(1);
    const sortOrder = (nextOrder[0]?.n ?? -1) + 1;
    await pool.query(
      "INSERT INTO store_collection_products (collection_id, product_id, sort_order) VALUES ($1, $2, $3)",
      [cid, productId, sortOrder],
    );
  }
  return { ok: true as const };
}

export async function listCollectionMembershipByStore(storeId: string) {
  return db
    .select({
      productId: storeCollectionProductsTable.productId,
      collectionId: storeCollectionsTable.id,
      name: storeCollectionsTable.name,
    })
    .from(storeCollectionProductsTable)
    .innerJoin(
      storeCollectionsTable,
      eq(storeCollectionProductsTable.collectionId, storeCollectionsTable.id),
    )
    .where(
      and(
        eq(storeCollectionsTable.storeId, storeId),
        eq(storeCollectionsTable.collectionKind, "manual"),
      ),
    );
}

export async function getManualCollectionIdsForProduct(productId: string, storeId: string) {
  const rows = await db
    .select({ collectionId: storeCollectionProductsTable.collectionId })
    .from(storeCollectionProductsTable)
    .innerJoin(
      storeCollectionsTable,
      eq(storeCollectionProductsTable.collectionId, storeCollectionsTable.id),
    )
    .where(
      and(
        eq(storeCollectionProductsTable.productId, productId),
        eq(storeCollectionsTable.storeId, storeId),
        eq(storeCollectionsTable.collectionKind, "manual"),
      ),
    );
  return rows.map((r) => r.collectionId);
}

export async function listPublicCollectionsBySlug(storeSlug: string) {
  const [store] = await db
    .select()
    .from(storesTable)
    .where(and(eq(storesTable.slug, storeSlug), eq(storesTable.isActive, true)))
    .limit(1);
  if (!store) return [];
  return db
    .select({
      id: storeCollectionsTable.id,
      name: storeCollectionsTable.name,
      slug: storeCollectionsTable.slug,
      image: storeCollectionsTable.image,
      sortOrder: storeCollectionsTable.sortOrder,
      maxProducts: storeCollectionsTable.maxProducts,
    })
    .from(storeCollectionsTable)
    .where(and(eq(storeCollectionsTable.storeId, store.id), eq(storeCollectionsTable.isActive, true)))
    .orderBy(asc(storeCollectionsTable.sortOrder), asc(storeCollectionsTable.name));
}

export async function findPublicCollectionBySlugForStore(
  storeSlug: string,
  collectionSlug: string,
) {
  const [store] = await db
    .select()
    .from(storesTable)
    .where(and(eq(storesTable.slug, storeSlug), eq(storesTable.isActive, true)))
    .limit(1);
  if (!store) return null;
  const [c] = await db
    .select()
    .from(storeCollectionsTable)
    .where(
      and(
        eq(storeCollectionsTable.storeId, store.id),
        eq(storeCollectionsTable.slug, collectionSlug),
        eq(storeCollectionsTable.isActive, true),
      ),
    )
    .limit(1);
  return c ?? null;
}
