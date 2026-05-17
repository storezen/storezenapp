import * as Sentry from "@sentry/node";
import { expressIntegration } from "@sentry/node";

const dsn = process.env.SENTRY_DSN;

export function initSentry() {
  if (!dsn) {
    console.warn("[Sentry] SENTRY_DSN not configured — skipping initialization");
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

  console.info("[Sentry] Initialized");
}

export function setupSentryErrorHandler(app: import("express").Express) {
  if (!dsn) return;
  Sentry.setupExpressErrorHandler(app);
}

export function getSentryDSN(): string | undefined {
  return dsn;
}
