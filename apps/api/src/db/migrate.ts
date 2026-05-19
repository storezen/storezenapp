import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const envPath = path.resolve(process.cwd(), ".env");
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { sql } = await import("drizzle-orm");
const { logger } = await import("../lib/logger");
const { db, pool } = await import("./index");

function findMigrationsFolder(): string {
  const candidates = [
    path.resolve(__dirname, "drizzle"),     // inside dist/ (build copies here)
    path.resolve(__dirname, "../drizzle"),  // sibling of dist/
    path.resolve(process.cwd(), "drizzle"), // project root
    path.resolve(process.cwd(), "apps/api/drizzle"), // monorepo source
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  logger.warn("Could not find drizzle migrations folder, falling back to cwd/drizzle");
  return path.resolve(process.cwd(), "drizzle");
}

export async function runMigrations(): Promise<void> {
  const migrationsFolder = findMigrationsFolder();
  const journalPath = path.resolve(migrationsFolder, "meta/_journal.json");

  if (!existsSync(journalPath)) {
    logger.warn({ journalPath }, "No migration journal found — skipping");
    return;
  }

  const journal = JSON.parse(readFileSync(journalPath, "utf-8"));

  await db.execute(sql`CREATE SCHEMA IF NOT EXISTS drizzle`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )
  `);

  const rows = await db.execute(
    sql`SELECT hash FROM drizzle.__drizzle_migrations`
  );
  const rawRows = rows as unknown as { rows: { hash: string }[] };
  const appliedHashes = new Set(rawRows?.rows?.map(r => r.hash) ?? []);

  for (const entry of journal.entries) {
    const sqlPath = path.resolve(migrationsFolder, `${entry.tag}.sql`);
    if (!existsSync(sqlPath)) {
      logger.warn({ tag: entry.tag }, "Migration SQL file not found — skipping");
      continue;
    }

    const content = readFileSync(sqlPath, "utf-8");
    const hash = createHash("sha256").update(content).digest("hex");

    if (appliedHashes.has(hash)) continue;

    const parts = content
      .split(/--->?\s+statement-breakpoint/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of parts) {
      try {
        await db.execute(sql.raw(stmt));
      } catch (e: unknown) {
        const msg =
          (e as { cause?: { message?: string }; message?: string })?.cause?.message ??
          (e as { message?: string })?.message ??
          "";
        if (
          msg.includes("already exists") ||
          msg.includes("duplicate key") ||
          msg.includes("duplicate column")
        ) {
          continue;
        }
        logger.error({ err: msg, stmt: stmt.slice(0, 100) }, "Migration statement failed");
        throw e;
      }
    }

    await db.execute(
      sql`INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES (${hash}, ${entry.when})`
    );
    logger.info({ tag: entry.tag }, "Migration applied");
  }

  logger.info("Drizzle migrations completed");
}

async function runCli() {
  try {
    await runMigrations();
  } finally {
    await pool.end();
  }
}

const isMigrateCli =
  typeof process.argv[1] === "string" &&
  (process.argv[1].includes("migrate") || process.argv[1].endsWith("migrate.ts"));

if (isMigrateCli) {
  runCli()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
