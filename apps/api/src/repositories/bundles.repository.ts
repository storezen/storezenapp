import { eq } from "drizzle-orm";
import { db, pool, bundleItemsTable, bundlesTable, productsTable } from "../db";

export async function findBundlesByStoreId(storeId: string) {
  return db
    .select()
    .from(bundlesTable)
    .where(eq(bundlesTable.storeId, storeId))
    .orderBy(bundlesTable.createdAt);
}

export async function findBundleById(id: string) {
  const [bundle] = await db
    .select()
    .from(bundlesTable)
    .where(eq(bundlesTable.id, id))
    .limit(1);
  return bundle ?? null;
}

export async function findBundleByIdAndStore(id: string, storeId: string) {
  const [bundle] = await db
    .select()
    .from(bundlesTable)
    .where(eq(bundlesTable.id, id))
    .limit(1);
  return bundle && bundle.storeId === storeId ? bundle : null;
}

export async function findBundleItemsByBundleId(bundleId: string) {
  return db
    .select({
      id: bundleItemsTable.id,
      productId: bundleItemsTable.productId,
      quantity: bundleItemsTable.quantity,
      name: productsTable.name,
      price: productsTable.price,
      salePrice: productsTable.salePrice,
      image: productsTable.images,
    })
    .from(bundleItemsTable)
    .leftJoin(productsTable, eq(bundleItemsTable.productId, productsTable.id))
    .where(eq(bundleItemsTable.bundleId, bundleId));
}

export async function createBundle(data: {
  storeId: string;
  name: string;
  slug: string;
  discountType: string;
  discountValue: number;
}) {
  const id = crypto.randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO "bundles" ("id", "store_id", "name", "slug", "discount_type", "discount_value") VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [id, data.storeId, data.name, data.slug, data.discountType, String(data.discountValue)]
  );
  return rows[0];
}

export async function updateBundle(
  id: string,
  data: {
    name?: string;
    slug?: string;
    discountType?: string;
    discountValue?: number;
    isActive?: boolean;
  }
) {
  const sets: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  if (data.name) { sets.push(`"name" = $${idx++}`); values.push(data.name); }
  if (data.slug) { sets.push(`"slug" = $${idx++}`); values.push(data.slug); }
  if (data.discountType) { sets.push(`"discount_type" = $${idx++}`); values.push(data.discountType); }
  if (data.discountValue !== undefined) { sets.push(`"discount_value" = $${idx++}`); values.push(String(data.discountValue)); }
  if (data.isActive !== undefined) { sets.push(`"is_active" = $${idx++}`); values.push(data.isActive); }
  if (sets.length === 0) return;
  values.push(id);
  const { rows } = await pool.query(
    `UPDATE "bundles" SET ${sets.join(", ")} WHERE "id" = $${idx} RETURNING *`,
    values
  );
  return rows[0] ?? null;
}

export async function deleteBundle(id: string) {
  await pool.query(`DELETE FROM "bundle_items" WHERE "bundle_id" = $1`, [id]);
  await pool.query(`DELETE FROM "bundles" WHERE "id" = $1`, [id]);
}

export async function addBundleItem(bundleId: string, productId: string, quantity: number = 1) {
  const { rows } = await pool.query(
    `INSERT INTO "bundle_items" ("bundle_id", "product_id", "quantity") VALUES ($1, $2, $3) RETURNING *`,
    [bundleId, productId, quantity]
  );
  return rows[0];
}

export async function removeBundleItem(id: string) {
  await pool.query(`DELETE FROM "bundle_items" WHERE "id" = $1`, [id]);
}

export async function updateBundleItem(id: string, quantity: number) {
  const { rows } = await pool.query(
    `UPDATE "bundle_items" SET "quantity" = $1 WHERE "id" = $2 RETURNING *`,
    [quantity, id]
  );
  return rows[0];
}

export async function clearBundleItems(bundleId: string) {
  await pool.query(`DELETE FROM "bundle_items" WHERE "bundle_id" = $1`, [bundleId]);
}