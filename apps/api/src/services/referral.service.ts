import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "../db";
import { referralsTable, referralRewardsTable, influencersTable, ordersTable } from "../db/schema";
import { logger } from "../lib/logger";

// ── Referral Event Logging ──

export async function trackReferralClick(storeId: string, influencerId: string, refCode: string, visitorPhone?: string) {
  const [ref] = await db.insert(referralsTable).values({
    id: randomUUID(),
    storeId,
    influencerId,
    refCode,
    visitorPhone: visitorPhone ?? null,
    status: "clicked",
  }).returning();
  return ref;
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

  await db.update(referralsTable)
    .set({ status: "ordered", orderId })
    .where(eq(referralsTable.id, referral.id));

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

  const [updated] = await db.update(referralsTable)
    .set({ status: "converted" })
    .where(eq(referralsTable.id, referral.id))
    .returning();

  // Issue reward
  await db.insert(referralRewardsTable).values({
    id: randomUUID(),
    storeId: referral.storeId,
    influencerId: referral.influencerId,
    referralId: referral.id,
    orderId,
    type: "commission",
    value: String(commission),
    status: "issued",
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
  });

  // Update influencer totals
  await db.update(influencersTable)
    .set({
      totalOrders: sql`${influencersTable.totalOrders} + 1`,
      totalCommission: sql`${Number(influencer.totalCommission ?? 0) + commission}::text`,
    })
    .where(eq(influencersTable.id, referral.influencerId));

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

  await db.update(referralRewardsTable)
    .set({ status: "redeemed", redeemedAt: new Date() })
    .where(eq(referralRewardsTable.id, rewardId));

  return reward;
}
