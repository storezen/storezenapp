import { createAuditLog, getAuditLogs as repoGetAuditLogs } from "../repositories/audit.repository";

export type AuditAction =
  | "STORE_TOGGLE"
  | "STORE_PLAN_CHANGE"
  | "USER_BAN"
  | "USER_PLAN_CHANGE"
  | "SETTINGS_UPDATE"
  | "ADMIN_LOGIN";

export async function logAction(
  adminId: string,
  action: AuditAction,
  resourceType: string,
  resourceId?: string | null,
  details?: Record<string, unknown> | null,
) {
  return createAuditLog({ adminId, action, resourceType, resourceId, details });
}

export async function getRecentLogs(limit = 10) {
  return repoGetAuditLogs({ limit });
}
