import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, pool } from "../db";
import { productsTable } from "../db/schema";
import { logger } from "../lib/logger";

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

router.get("/health/fix", async (_req, res) => {
  const stmts = [
    `CREATE TABLE IF NOT EXISTS "feature_flags" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, "key" varchar(100) NOT NULL, "name" varchar(255) NOT NULL, "description" text, "enabled" boolean DEFAULT false NOT NULL, "category" varchar(20) DEFAULT 'general' NOT NULL, "rollout_percent" integer DEFAULT 0 NOT NULL, "metadata" jsonb DEFAULT '{}'::jsonb, "created_at" timestamp with time zone DEFAULT now(), "updated_at" timestamp with time zone DEFAULT now(), CONSTRAINT "feature_flags_key_unique" UNIQUE("key"))`,
    `CREATE TABLE IF NOT EXISTS "media" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, "store_id" uuid NOT NULL, "user_id" uuid NOT NULL, "url" varchar(1024) NOT NULL, "public_id" varchar(500), "filename" varchar(255) NOT NULL, "original_name" varchar(255) NOT NULL, "mime_type" varchar(100) NOT NULL, "size" integer DEFAULT 0 NOT NULL, "width" integer, "height" integer, "folder" varchar(255), "created_at" timestamp with time zone DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS "webhook_events" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, "provider" varchar(20) NOT NULL, "event_id" varchar(255) NOT NULL, "event_type" varchar(100) NOT NULL, "payload" jsonb DEFAULT '{}'::jsonb, "status" varchar(20) DEFAULT 'processed', "processed_at" timestamp with time zone DEFAULT now(), "retry_count" integer DEFAULT 0, "last_error" text, "created_at" timestamp with time zone DEFAULT now())`,
    `ALTER TABLE "media" ADD CONSTRAINT "media_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action`,
    `ALTER TABLE "media" ADD CONSTRAINT "media_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "webhook_event_uniq" ON "webhook_events" ("provider","event_id")`,
  ];
  const results: { stmt: string; status: string; msg?: string }[] = [];
  for (const stmt of stmts) {
    try {
      await db.execute(sql.raw(stmt));
      results.push({ stmt: stmt.slice(0, 50), status: "ok" });
    } catch (e: any) {
      results.push({ stmt: stmt.slice(0, 50), status: "error", msg: (e?.cause?.message ?? e?.message ?? "").slice(0, 100) });
    }
  }
  res.json({ ok: true, results });
});

router.get("/health/test-ff", async (_req, res) => {
  try {
    const result = await db.execute(sql`SELECT count(*)::int as cnt FROM feature_flags`);
    res.json({ count: result.rows?.[0]?.cnt ?? 0 });
  } catch (e: any) {
    res.json({ error: e?.cause?.message ?? e?.message ?? "unknown" });
  }
});

router.get("/health/db-test", async (_req, res) => {
  try {
    const rAll = await pool.query(`SELECT count(*)::int as cnt FROM "products"`);
    const rId = await pool.query(`SELECT id, name FROM "products" WHERE "id" = $1`, ["56c928e1-3c5f-4e6b-b281-8a1e67e5492b"]);
    const rAllDb = await db.select({ count: sql<number>`count(*)::int` }).from(productsTable);
    res.json({
      pool_count: rAll.rows[0]?.cnt ?? 0,
      pool_id: rId.rows,
      pool_session: await pool.query(`SELECT current_database(), current_schema, inet_server_addr()`).then((r: any) => r.rows),
      db_count: rAllDb[0]?.count ?? 0,
    });
  } catch (e: any) {
    res.json({ error: e?.cause?.message ?? e?.message ?? "unknown", stack: e?.stack?.slice(0, 500) });
  }
});

export default router;
