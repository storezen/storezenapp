import { and, eq, desc } from "drizzle-orm";
import { db, pool, reviewsTable } from "../db";

export async function findReviewsByProductId(productId: string, approvedOnly = true) {
  return db
    .select()
    .from(reviewsTable)
    .where(
      approvedOnly
        ? and(eq(reviewsTable.productId, productId), eq(reviewsTable.isApproved, true))
        : eq(reviewsTable.productId, productId)
    )
    .orderBy(desc(reviewsTable.createdAt));
}

export async function findReviewById(id: string) {
  const [review] = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.id, id))
    .limit(1);
  return review ?? null;
}

export async function createReview(data: {
  storeId: string;
  productId: string;
  customerName: string;
  rating: number;
  comment?: string;
  images?: string[];
  isApproved?: boolean;
}) {
  const id = crypto.randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO "reviews" ("id", "store_id", "product_id", "customer_name", "rating", "comment", "images", "is_approved") VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      id,
      data.storeId,
      data.productId,
      data.customerName,
      data.rating,
      data.comment,
      JSON.stringify(data.images ?? []),
      data.isApproved ?? false,
    ]
  );
  return rows[0];
}

export async function updateReview(id: string, data: {
  rating?: number;
  comment?: string;
  images?: string[];
  isApproved?: boolean;
}) {
  const sets: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  if (data.rating !== undefined) { sets.push(`"rating" = $${idx++}`); values.push(data.rating); }
  if (data.comment !== undefined) { sets.push(`"comment" = $${idx++}`); values.push(data.comment); }
  if (data.images !== undefined) { sets.push(`"images" = $${idx++}`); values.push(JSON.stringify(data.images)); }
  if (data.isApproved !== undefined) { sets.push(`"is_approved" = $${idx++}`); values.push(data.isApproved); }
  if (sets.length === 0) return;
  values.push(id);
  const { rows } = await pool.query(
    `UPDATE "reviews" SET ${sets.join(", ")} WHERE "id" = $${idx} RETURNING *`,
    values
  );
  return rows[0] ?? null;
}

export async function deleteReview(id: string) {
  await pool.query(`DELETE FROM "reviews" WHERE "id" = $1`, [id]);
}

export async function getProductRatingStats(productId: string) {
  const reviews = await db
    .select({ rating: reviewsTable.rating })
    .from(reviewsTable)
    .where(and(eq(reviewsTable.productId, productId), eq(reviewsTable.isApproved, true)));

  if (reviews.length === 0) {
    return { count: 0, average: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  }

  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  const average = total / reviews.length;

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    if (r.rating >= 1 && r.rating <= 5) {
      distribution[r.rating as keyof typeof distribution]++;
    }
  });

  return {
    count: reviews.length,
    average: Math.round(average * 10) / 10,
    distribution,
  };
}