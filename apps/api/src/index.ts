import app, { httpServer } from "./app";
import { runMigrations } from "./db/migrate";
import { seedDatabase, ensureAdminUser } from "./db/seed";
import { logger } from "./lib/logger";
import { startScheduler } from "./services/scheduler";
import { drainEventQueue } from "./services/analytics.service";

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

async function start() {
  try {
    await runMigrations();
    logger.info("Drizzle migrations completed");
  } catch (err) {
    logger.warn({ err }, "Drizzle migrations failed - continuing anyway");
  }

  // Always ensure admin user exists on every startup (idempotent)
  try {
    await ensureAdminUser();
    logger.info("Admin user verified");
  } catch (err) {
    logger.warn({ err }, "Admin user check failed - continuing anyway");
  }

  // Seed demo data only when store count is 0
  try {
    await seedDatabase();
  } catch (err) {
    logger.warn({ err }, "Seed failed - continuing anyway");
  }
}

async function main() {
  try {
    await start();
  } catch (err) {
    logger.error({ err }, "Startup failed (migrations or seed)");
    process.exit(1);
  }

  httpServer.listen(port, () => {
    logger.info({ port }, "Server listening");
    startScheduler();
    // Drain analytics event queue from Redis every 5s
    setInterval(() => drainEventQueue().catch(() => {}), 5000);
  });
}

main();

// Global error handlers for production safety
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception - exiting");
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "Unhandled rejection - exiting");
  process.exit(1);
});
