import { type AuditAction } from "../services/audit.service";

type AuditLogEntry = {
  id: string;
  adminId: string;
  action: AuditAction;
  resourceType: string;
  resourceId: string | null;
  details: Record<string, unknown> | null;
  createdAt: Date;
};

const logs: AuditLogEntry[] = [];

export async function createAuditLog(data: {
  adminId: string;
  action: AuditAction;
  resourceType: string;
  resourceId?: string | null;
  details?: Record<string, unknown> | null;
}) {
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    adminId: data.adminId,
    action: data.action,
    resourceType: data.resourceType,
    resourceId: data.resourceId ?? null,
    details: data.details ?? null,
    createdAt: new Date(),
  };
  logs.unshift(entry);
  return entry;
}

export async function getAuditLogs(filters?: {
  adminId?: string;
  action?: AuditAction;
  resourceType?: string;
  limit?: number;
  offset?: number;
}) {
  let filtered = [...logs];
  if (filters?.adminId) filtered = filtered.filter((l) => l.adminId === filters.adminId);
  if (filters?.action) filtered = filtered.filter((l) => l.action === filters.action);
  if (filters?.resourceType) filtered = filtered.filter((l) => l.resourceType === filters.resourceType);

  const limit = filters?.limit ?? 50;
  const offset = filters?.offset ?? 0;
  const items = filtered.slice(offset, offset + limit);
  return { items, total: filtered.length };
}
