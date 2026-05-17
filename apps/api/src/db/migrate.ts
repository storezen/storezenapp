import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { logger } from "../lib/logger";
import { db, pool } from "./index";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function findMigrationsFolder(): string {
  // Production: built at apps/api/dist/index.mjs → ../drizzle
  const fromDist = path.resolve(__dirname, "../drizzle");
  if (existsSync(fromDist)) return fromDist;

  // Dev (tsx): cwd = apps/api/ → drizzle/
  const fromCwd = path.resolve(process.cwd(), "drizzle");
  if (existsSync(fromCwd)) return fromCwd;

  // Render: start command runs from repo root → apps/api/drizzle/
  const fromRender = path.resolve(process.cwd(), "apps/api/drizzle");
  if (existsSync(fromRender)) return fromRender;

  logger.warn("Could not find drizzle migrations folder, falling back to cwd/drizzle");
  return fromCwd;
}

export async function runMigrations(): Promise<void> {
  const migrationsFolder = findMigrationsFolder();
  logger.info({ migrationsFolder }, "Running Drizzle migrations");
  try {
    await migrate(db, { migrationsFolder });
    logger.info("Drizzle migrations completed successfully");
  } catch (err) {
    logger.error({ err, migrationsFolder }, "Drizzle migrations failed");
    throw err;
  }
}

/** CLI: `pnpm run db:migrate:run` */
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
