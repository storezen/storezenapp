import { eq, and, sql } from "drizzle-orm";
import { db, productsTable } from "../db";
import { logger } from "../lib/logger";

export interface CategoryWithCount {
  name: string;
  productCount: number;
}

export async function listStoreCategories(storeId: string): Promise<CategoryWithCount[]> {
  const rows = await db
    .select({
      name: productsTable.category,
      productCount: sql<number>`count(*)::int`,
    })
    .from(productsTable)
    .where(
      and(
        eq(productsTable.storeId, storeId),
        sql`${productsTable.category} IS NOT NULL`,
        sql`${productsTable.category} != ''`,
      ),
    )
    .groupBy(productsTable.category)
    .orderBy(productsTable.category);

  return rows.map((r) => ({
    name: r.name!,
    productCount: r.productCount,
  }));
}

export async function renameStoreCategory(
  storeId: string,
  oldName: string,
  newName: string,
): Promise<void> {
  await db
    .update(productsTable)
    .set({ category: newName })
    .where(
      and(
        eq(productsTable.storeId, storeId),
        eq(productsTable.category, oldName),
      ),
    );

  logger.info({ storeId, oldName, newName }, "Category renamed");
}

export async function mergeStoreCategories(
  storeId: string,
  from: string,
  into: string,
): Promise<void> {
  await db
    .update(productsTable)
    .set({ category: into })
    .where(
      and(
        eq(productsTable.storeId, storeId),
        eq(productsTable.category, from),
      ),
    );

  logger.info({ storeId, from, into }, "Categories merged");
}

export async function deleteStoreCategory(
  storeId: string,
  name: string,
): Promise<void> {
  await db
    .update(productsTable)
    .set({ category: null })
    .where(
      and(
        eq(productsTable.storeId, storeId),
        eq(productsTable.category, name),
      ),
    );

  logger.info({ storeId, category: name }, "Category deleted (products uncategorized)");
}
