import { type NextFunction, type Request, type Response } from "express";
import { getUserSubscription } from "../services/billing.service";
import { checkLimit } from "../services/usage.service";
import { logger } from "../lib/logger";

/**
 * Attach plan & usage info to request for downstream handlers/views
 */
export async function attachPlanInfo(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.id) return next();
  try {
    const sub = await getUserSubscription(req.user.id);
    if (sub) {
      (req as any).subscription = sub.subscription;
      (req as any).plan = sub.plan;
    }
  } catch (error) {
    logger.error({ err: error, userId: req.user.id }, "Failed to attach plan info");
  }
  next();
}

/**
 * Require a specific feature from the user's plan.
 * Plan `limits` is a JSONB object like { products: 50, team_members: 3, ... }
 * `-1` means unlimited.
 */
export function requireFeature(feature: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user?.id) {
      return res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
    }
    try {
      const sub = await getUserSubscription(req.user.id);
      if (!sub) {
        return res.status(403).json({ error: "PLAN_REQUIRED", message: "No active subscription" });
      }
      const limits = (sub.plan.limits as Record<string, number>) ?? {};
      const limit = limits[feature];
      if (limit === undefined) {
        return res.status(403).json({ error: "FEATURE_NOT_FOUND", message: `Feature "${feature}" is not defined` });
      }
      if (limit === 0) {
        return res.status(403).json({
          error: "UPGRADE_REQUIRED",
          message: `Your plan does not include "${feature}". Upgrade to unlock.`,
          feature,
          plan: sub.plan.slug,
        });
      }
      next();
      return;
    } catch (error) {
      res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to check plan" });
      return;
    }
  };
}

export function requireCapacity(metric: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user?.id) { res.status(401).json({ error: "UNAUTHORIZED" }); return; }
    try {
      const result = await checkLimit(req.user.id, metric);
      if (!result.allowed) {
        res.status(403).json({
          error: "LIMIT_EXCEEDED",
          message: `You have reached the ${metric} limit (${result.current}/${result.limit}). Upgrade to increase.`,
          metric,
          current: result.current,
          limit: result.limit,
        });
        return;
      }
      next();
      return;
    } catch {
      res.status(500).json({ error: "INTERNAL_ERROR" });
      return;
    }
  };
}

/**
 * Express middleware to guard limits automatically (used in routers).
 * req.user must be populated (authenticate middleware runs first).
 */
export function planGuard(feature: string) {
  return [requireFeature(feature)];
}
