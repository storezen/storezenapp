import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  const checks: Record<string, string> = {};

  // Database check
  try {
    const result = await db.execute(sql`SELECT 1 AS ok`);
    checks.database = result.rows?.[0]?.ok === 1 ? "ok" : "error";
  } catch (err) {
    checks.database = "error";
    logger.error({ err }, "Health check — database failed");
  }

  const healthy = Object.values(checks).every((v) => v === "ok");

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks,
  });
});

export default router;
