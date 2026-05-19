import app, { httpServer } from "./app";
import { runMigrations } from "./db/migrate";
import { seedDatabase, ensureAdminUser } from "./db/seed";
import { seedFeatureFlags } from "./services/feature-flags.service";
import { pool } from "./db";
import { redis } from "./lib/cache";
import { closeQueueConnection } from "./lib/queue";
import { logger } from "./lib/logger";
import { startScheduler } from "./services/scheduler";
import { drainEventQueue } from "./services/analytics.service";
import { startEmailWorker } from "./workers/email.worker";
import { validateEnv } from "./lib/env";

const SHUTDOWN_TIMEOUT_MS = 15_000;
let shuttingDown = false;

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.warn({ signal }, "Shutdown signal received — draining connections");

  const timer = setTimeout(() => {
    logger.fatal("Forced shutdown after timeout — exiting");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    // Stop accepting new connections
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    logger.info("HTTP server closed");

    // Drain database pool
    await pool.end();
    logger.info("Database pool drained");

    // Close BullMQ Redis connection
    await closeQueueConnection();

    // Close cache Redis connection
    try {
      await redis.quit();
    } catch {
      redis.disconnect();
    }
    logger.info("Redis connections closed");

    clearTimeout(timer);
    logger.info("Graceful shutdown complete");
    process.exit(0);
  } catch (err) {
    logger.fatal({ err }, "Error during shutdown — exiting");
    clearTimeout(timer);
    process.exit(1);
  }
}

async function start() {
  try {
    await runMigrations();
    logger.info("Drizzle migrations completed");
  } catch (err: any) {
    const cause = err?.cause?.message ?? err?.message ?? "";
    logger.warn({ err: cause }, "Drizzle migrations failed - continuing anyway");
  }

  // Always ensure admin user exists on every startup (idempotent)
  try {
    await ensureAdminUser();
    logger.info("Admin user verified");
  } catch (err: any) {
    const cause = err?.cause?.message ?? err?.message ?? "";
    logger.warn({ err: cause }, "Admin user check failed - continuing anyway");
  }

  // Seed default feature flags
  try {
    await seedFeatureFlags();
    logger.info("Default feature flags seeded");
  } catch (err: any) {
    const cause = err?.cause?.message ?? err?.message ?? "";
    logger.warn({ err: cause }, "Feature flag seed failed - continuing anyway");
  }

  // Seed demo data only when store count is 0
  try {
    await seedDatabase();
  } catch (err: any) {
    const cause = err?.cause?.message ?? err?.message ?? "";
    logger.warn({ err: cause }, "Seed failed - continuing anyway");
  }
}

async function main() {
  const envCheck = validateEnv();
  if (!envCheck.valid) {
    logger.fatal({ missing: envCheck.missing }, "Missing required environment variables — exiting");
    process.exit(1);
  }

  try {
    await start();
  } catch (err) {
    logger.error({ err }, "Startup failed (migrations or seed)");
    process.exit(1);
  }

  httpServer.listen(port, () => {
    logger.info({ port }, "Server listening");
    startScheduler();
    startEmailWorker();
    // Drain analytics event queue from Redis every 5s
    setInterval(() => drainEventQueue().catch((err) => logger.error({ err }, "Event queue drain failed")), 5000);
  });
}

main();

// Graceful shutdown handlers
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Global error handlers for production safety
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception - exiting");
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "Unhandled rejection - exiting");
  process.exit(1);
});
