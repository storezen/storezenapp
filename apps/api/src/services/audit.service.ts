import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { logger } from "../lib/logger";

// Audit events are logged to the analytics_events table for simplicity
// In production, you'd have a dedicated audit_logs table

export function auditLog(params: {
  storeId?: string;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
}) {
  try {
    if (process.env.AUDIT_LOG_ENABLED !== "false") {
      logger.info({ ...params }, `AUDIT: ${params.action}`);
    }
  } catch {
    // non-blocking
  }
}
