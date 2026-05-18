import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { logger } from "../lib/logger";
import { pool } from "../db";
import { ensureAdminUser } from "../db/seed";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  const checks: Record<string, string> = {};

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

router.get("/health/db", async (_req, res) => {
  const diagnostics: Record<string, unknown> = { database: "checking", tables: {}, admin: "checking" };

  try {
    const tables = await db.execute(sql`
      SELECT table_name, (
        SELECT count(*)::int
        FROM information_schema.columns c
        WHERE c.table_name = t.table_name AND c.table_schema = t.table_schema
      ) as col_count
      FROM information_schema.tables t
      WHERE t.table_schema = 'public'
      ORDER BY t.table_name
    `);
    const rows = tables.rows as { table_name: string; col_count: number }[];
    diagnostics.tables = Object.fromEntries(rows.map((r: any) => [r.table_name, r.col_count]));
    diagnostics.table_count = rows.length;

    if (rows.length === 0) {
      diagnostics.database = "empty";
    } else {
      diagnostics.database = "ok";
    }
  } catch (err: any) {
    diagnostics.database = "error";
    diagnostics.error = err?.cause?.message ?? err?.message ?? String(err);
  }

  // Check users table specifically
  try {
    if (diagnostics.tables && typeof diagnostics.tables === 'object' && 'users' in (diagnostics.tables as Record<string, unknown>)) {
      const userCols = await db.execute(sql`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'users'
        ORDER BY ordinal_position
      `);
      diagnostics.users_columns = (userCols.rows as any[]).map((r: any) => ({
        name: r.column_name,
        type: r.data_type,
        nullable: r.is_nullable,
      }));

      const userCount = await db.execute(sql`SELECT count(*)::int as cnt FROM "users"`);
      diagnostics.user_count = (userCount.rows as any[])[0]?.cnt ?? 0;
    } else {
      diagnostics.users_table = "missing";
    }
  } catch (err: any) {
    diagnostics.users_check_error = err?.cause?.message ?? err?.message ?? String(err);
  }

  // Check drizzle migrations
  try {
    const migRows = await db.execute(sql`
      SELECT * FROM drizzle.__drizzle_migrations ORDER BY created_at DESC
    `);
    diagnostics.migrations = (migRows.rows as any[]).map((r: any) => ({
      id: r.id,
      hash: r.hash?.slice(0, 12),
      created_at: new Date(Number(r.created_at)).toISOString(),
    }));
  } catch {
    diagnostics.migrations = "no migration tracking table";
  }

  res.json(diagnostics);
});

export default router;
