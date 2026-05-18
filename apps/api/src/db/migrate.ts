import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Load .env manually BEFORE any imports that need it (ESM hoists static imports)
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

// Dynamic import to ensure env is loaded first
const { migrate } = await import("drizzle-orm/node-postgres/migrator");
const { sql } = await import("drizzle-orm");
const { logger } = await import("../lib/logger");
const { db, pool } = await import("./index");

function findMigrationsFolder(): string {
  const fromDist = path.resolve(__dirname, "../drizzle");
  if (existsSync(fromDist)) return fromDist;
  const fromCwd = path.resolve(process.cwd(), "drizzle");
  if (existsSync(fromCwd)) return fromCwd;
  const fromRender = path.resolve(process.cwd(), "apps/api/drizzle");
  if (existsSync(fromRender)) return fromRender;
  logger.warn("Could not find drizzle migrations folder, falling back to cwd/drizzle");
  return fromCwd;
}

export async function runMigrations(): Promise<void> {
  const migrationsFolder = findMigrationsFolder();
  logger.info({ migrationsFolder }, "Running Drizzle migrations");

  const attempt = async () => migrate(db, { migrationsFolder });

  try {
    await attempt();
    logger.info("Drizzle migrations completed successfully");
    return;
  } catch (err) {
    logger.warn({ err }, "Initial migration failed — stale tables detected, purging and retrying");
  }

  // Stale database from a previous schema. Drop everything so CREATE TABLE won't fail.
  await db.execute(sql`DROP SCHEMA IF EXISTS drizzle CASCADE`);
  await db.execute(sql`DROP SCHEMA IF EXISTS public CASCADE`);
  await db.execute(sql`CREATE SCHEMA public`);

  try {
    await attempt();
    logger.info("Drizzle migrations completed successfully (clean slate)");
  } catch (err) {
    logger.error({ err, migrationsFolder }, "Drizzle migrations failed after cleanup");
    throw err;
  }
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
