import * as Sentry from "@sentry/node";
import { expressIntegration } from "@sentry/node";
import { logger } from "./logger";

export function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    logger.warn("[Sentry] SENTRY_DSN not configured — skipping initialization");
    return;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? "development",
    tracesSampleRate: 0.2,
    integrations: [
      expressIntegration(),
    ],
  });

  logger.info("[Sentry] Initialized");
}

export function setupSentryErrorHandler(app: import("express").Express) {
  if (!process.env.SENTRY_DSN) return;
  Sentry.setupExpressErrorHandler(app);
}

export function getSentryDSN(): string | undefined {
  return process.env.SENTRY_DSN;
}