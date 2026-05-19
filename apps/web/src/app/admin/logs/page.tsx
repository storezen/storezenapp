"use client";

import { useState, useEffect, useCallback } from "react";
import { ScrollText, Search, Download, AlertTriangle, Info, Shield, Activity, User, Settings, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { authFetch } from "@/lib/api";
import { SkeletonTable } from "@/components/ui/notifications/loading-states";

interface AuditLogEntry {
  id: string;
  adminId: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

const SEVERITY_MAP: Record<string, "info" | "warning" | "error"> = {
  STORE_TOGGLE: "info",
  STORE_PLAN_CHANGE: "info",
  USER_BAN: "warning",
  USER_PLAN_CHANGE: "info",
  SETTINGS_UPDATE: "info",
  ADMIN_LOGIN: "info",
};

const SEVERITY_META: Record<string, { icon: React.ElementType; color: string }> = {
  info: { icon: Info, color: "text-blue-400" },
  warning: { icon: AlertTriangle, color: "text-amber-400" },
  error: { icon: AlertTriangle, color: "text-red-400" },
};

const TYPE_MAP: Record<string, string> = {
  STORE_TOGGLE: "admin",
  STORE_PLAN_CHANGE: "admin",
  USER_BAN: "admin",
  USER_PLAN_CHANGE: "admin",
  SETTINGS_UPDATE: "admin",
  ADMIN_LOGIN: "auth",
};

const TYPE_META: Record<string, { icon: React.ElementType; color: string }> = {
  auth: { icon: Shield, color: "text-violet-400" },
  admin: { icon: User, color: "text-blue-400" },
  system: { icon: Activity, color: "text-emerald-400" },
  security: { icon: AlertTriangle, color: "text-red-400" },
  api: { icon: Settings, color: "text-amber-400" },
};

function formatAction(action: string): string {
  const map: Record<string, string> = {
    STORE_TOGGLE: "Store toggled",
    STORE_PLAN_CHANGE: "Plan changed",
    USER_BAN: "User banned",
    USER_PLAN_CHANGE: "User plan changed",
    SETTINGS_UPDATE: "Settings updated",
    ADMIN_LOGIN: "Admin login",
  };
  return map[action] || action.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function getActor(log: AuditLogEntry): string {
  if (log.details?.adminEmail) return String(log.details.adminEmail);
  if (log.details?.actor) return String(log.details.actor);
  return log.adminId.slice(0, 8);
}

function getTarget(log: AuditLogEntry): string {
  if (log.details?.target) return String(log.details.target);
  if (log.details?.resourceName) return String(log.details.resourceName);
  return log.resourceType + (log.resourceId ? ` (${log.resourceId.slice(0, 8)})` : "");
}

function getIp(log: AuditLogEntry): string | null {
  return (log.details?.ip as string) || null;
}

const PAGE_SIZE = 20;

export default function LogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`/admin/logs?limit=${PAGE_SIZE}&offset=${(page - 1) * PAGE_SIZE}`) as { logs?: { items?: AuditLogEntry[]; total?: number } };
      setLogs(res.logs?.items ?? []);
      setTotal(res.logs?.total ?? 0);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const filtered = logs.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return formatAction(log.action).toLowerCase().includes(q) || getActor(log).toLowerCase().includes(q) || getTarget(log).toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
            <ScrollText className="h-5 w-5 text-blue-400" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">System Logs</h1>
            <p className="mt-0.5 text-sm text-zinc-500">Audit trail — {total} entries</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50 transition-colors">
            <Download className="h-4 w-4" />
            Export
          </button>
          <button onClick={fetchLogs} className="p-2 hover:bg-zinc-800 rounded-lg transition-colors">
            <RefreshCw className="h-4 w-4 text-zinc-400" />
          </button>
        </div>
      </div>

      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Search logs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-9 rounded-lg bg-zinc-800 border border-zinc-700 pl-9 pr-3 text-sm text-zinc-300 placeholder-zinc-500 outline-none focus:border-zinc-600"
        />
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Severity</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Actor</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Target</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filtered.map((log) => {
                const severity = SEVERITY_MAP[log.action] || "info";
                const sev = SEVERITY_META[severity];
                const typeLabel = TYPE_MAP[log.action] || "admin";
                const typ = TYPE_META[typeLabel] || TYPE_META.admin;
                const SevIcon = sev.icon;
                const TypIcon = typ.icon;
                const ip = getIp(log);
                return (
                  <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <SevIcon className={cn("h-4 w-4", sev.color)} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <TypIcon className={cn("h-3.5 w-3.5", typ.color)} />
                        <span className="font-medium text-zinc-200">{formatAction(log.action)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-zinc-400">{getActor(log)}</span>
                      {ip && <span className="text-zinc-600 ml-1.5 text-[10px]">({ip})</span>}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">{getTarget(log)}</td>
                    <td className="px-4 py-3 text-right text-zinc-500 font-mono text-xs">
                      {new Date(log.createdAt).toLocaleString("en-PK", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-zinc-500">No log entries found</div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-800 px-4 py-3">
              <p className="text-xs text-zinc-500">Page {page} of {totalPages}</p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs text-zinc-500">{page}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-1.5 rounded text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
