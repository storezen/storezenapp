import { Router, type Request, type Response } from "express";
import { getReferralRewards, getReferralStats, redeemReward } from "../services/referral.service";
import { logger } from "../lib/logger";

const router = Router();

router.get("/referrals/rewards", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const influencerId = req.query.influencerId as string;
    if (!influencerId) { res.status(400).json({ error: "influencerId is required" }); return; }
    const rewards = await getReferralRewards(influencerId);
    res.json({ rewards });
  } catch (err) {
    logger.error({ err }, "GET /referrals/rewards error");
    res.status(500).json({ error: "Failed to get rewards" });
  }
});

router.get("/referrals/stats", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const stats = await getReferralStats(storeId);
    res.json({ stats });
  } catch (err) {
    logger.error({ err }, "GET /referrals/stats error");
    res.status(500).json({ error: "Failed to get referral stats" });
  }
});

router.post("/referrals/rewards/:id/redeem", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const reward = await redeemReward(req.params.id as string, storeId);
    res.json({ reward });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to redeem reward";
    res.status(400).json({ error: msg });
  }
});

export default router;
