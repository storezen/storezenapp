import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, pool } from "../db";
import { referralsTable, referralRewardsTable, influencersTable, ordersTable } from "../db/schema";
import { logger } from "../lib/logger";

// ── Referral Event Logging ──

export async function trackReferralClick(storeId: string, influencerId: string, refCode: string, visitorPhone?: string) {
  const id = randomUUID();
  const result = await pool.query(
    `INSERT INTO referrals (id, store_id, influencer_id, ref_code, visitor_phone, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [id, storeId, influencerId, refCode, visitorPhone ?? null, "clicked"],
  );
  return result.rows[0];
}

export async function trackReferralOrder(refCode: string, storeId: string, orderId: string) {
  // Find the referral that matches this refCode and store
  const referral = await db.query.referralsTable.findFirst({
    where: and(
      eq(referralsTable.refCode, refCode),
      eq(referralsTable.storeId, storeId),
      eq(referralsTable.status, "clicked"),
    ),
    orderBy: (r, { desc }) => [desc(r.clickedAt)],
  });
  if (!referral) return null;

  await pool.query(
    `UPDATE referrals SET status = $1, order_id = $2 WHERE id = $3`,
    ["ordered", orderId, referral.id],
  );

  return referral;
}

export async function convertReferral(orderId: string, total: number) {
  const referral = await db.query.referralsTable.findFirst({
    where: and(
      eq(referralsTable.orderId, orderId),
      eq(referralsTable.status, "ordered"),
    ),
  });
  if (!referral) return null;

  const influencer = await db.query.influencersTable.findFirst({
    where: eq(influencersTable.id, referral.influencerId),
  });
  if (!influencer) return null;

  const commission = (total * Number(influencer.commissionPercent ?? 10)) / 100;

  const updatedResult = await pool.query(
    `UPDATE referrals SET status = $1 WHERE id = $2 RETURNING *`,
    ["converted", referral.id],
  );
  const [updated] = updatedResult.rows;

  // Issue reward
  const rewardId = randomUUID();
  await pool.query(
    `INSERT INTO referral_rewards (id, store_id, influencer_id, referral_id, order_id, type, value, status, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [rewardId, referral.storeId, referral.influencerId, referral.id, orderId, "commission", String(commission), "issued", new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)],
  );

  // Update influencer totals
  await pool.query(
    `UPDATE influencers SET total_orders = total_orders + 1, total_commission = (COALESCE(total_commission::numeric, 0) + $1)::text WHERE id = $2`,
    [commission, referral.influencerId],
  );

  return updated;
}

// ── Reward Management ──

export async function getReferralRewards(influencerId: string) {
  return db.select()
    .from(referralRewardsTable)
    .where(eq(referralRewardsTable.influencerId, influencerId))
    .orderBy(referralRewardsTable.issuedAt);
}

export async function getReferralStats(storeId: string) {
  const clicks = await db.select({ count: sql<number>`count(*)::int` })
    .from(referralsTable)
    .where(and(eq(referralsTable.storeId, storeId), eq(referralsTable.status, "clicked")));

  const orders = await db.select({ count: sql<number>`count(*)::int` })
    .from(referralsTable)
    .where(and(eq(referralsTable.storeId, storeId), eq(referralsTable.status, "ordered")));

  const conversions = await db.select({ count: sql<number>`count(*)::int` })
    .from(referralsTable)
    .where(and(eq(referralsTable.storeId, storeId), eq(referralsTable.status, "converted")));

  return {
    clicks: clicks[0]?.count ?? 0,
    orders: orders[0]?.count ?? 0,
    conversions: conversions[0]?.count ?? 0,
  };
}

export async function redeemReward(rewardId: string, storeId: string) {
  const reward = await db.query.referralRewardsTable.findFirst({
    where: and(
      eq(referralRewardsTable.id, rewardId),
      eq(referralRewardsTable.storeId, storeId),
      eq(referralRewardsTable.status, "issued"),
    ),
  });
  if (!reward) throw new Error("Reward not found or already redeemed");

  await pool.query(
    `UPDATE referral_rewards SET status = $1, redeemed_at = $2 WHERE id = $3`,
    ["redeemed", new Date(), rewardId],
  );

  return reward;
}
