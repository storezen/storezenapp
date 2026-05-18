/**
 * WORKER ENTRY POINT
 *
 * Separate process for background job processing.
 * Run as a standalone service on Render for horizontal scaling.
 *
 * Usage:
 *   node ./dist/worker.mjs
 */
import "./lib/env";
import { logger } from "./lib/logger";
import { startEmailWorker } from "./workers/email.worker";

logger.info("Worker process starting");

const emailWorker = startEmailWorker();

if (!emailWorker) {
  logger.warn("No workers started — check REDIS_URL configuration");
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("Worker shutting down");
  await emailWorker?.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  logger.info("Worker shutting down");
  await emailWorker?.close();
  process.exit(0);
});
