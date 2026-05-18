"use client";

import { useState } from "react";
import { ScrollText, Search, Filter, Download, AlertTriangle, Info, Shield, Activity, User, Settings, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

type LogEntry = {
  id: string;
  action: string;
  actor: string;
  target: string;
  type: "auth" | "admin" | "system" | "security" | "api";
  severity: "info" | "warning" | "error";
  timestamp: string;
  ip?: string;
};

const LOGS: LogEntry[] = [
  { id: "1", action: "Admin login", actor: "admin@storezen.pk", target: "Auth system", type: "auth", severity: "info", timestamp: "2026-05-18 10:23:45", ip: "192.168.1.1" },
  { id: "2", action: "Store activated", actor: "admin@storezen.pk", target: "Organic Oasis", type: "admin", severity: "info", timestamp: "2026-05-18 10:15:00" },
  { id: "3", action: "User banned", actor: "admin@storezen.pk", target: "user@spam.com", type: "admin", severity: "warning", timestamp: "2026-05-18 09:45:12", ip: "10.0.0.5" },
  { id: "4", action: "Failed login attempt", actor: "unknown", target: "admin panel", type: "security", severity: "error", timestamp: "2026-05-18 09:30:00", ip: "203.0.113.50" },
  { id: "5", action: "Platform settings updated", actor: "admin@storezen.pk", target: "Platform config", type: "admin", severity: "info", timestamp: "2026-05-18 08:00:00" },
  { id: "6", action: "Database backup", actor: "system", target: "PostgreSQL", type: "system", severity: "info", timestamp: "2026-05-18 03:00:00" },
  { id: "7", action: "API rate limit exceeded", actor: "api-client-2", target: "/api/stores", type: "api", severity: "warning", timestamp: "2026-05-17 23:15:30", ip: "198.51.100.20" },
  { id: "8", action: "Document verification", actor: "system", target: "Trends Fashion", type: "system", severity: "info", timestamp: "2026-05-17 22:00:00" },
  { id: "9", action: "Payment webhook timeout", actor: "stripe", target: "Webhook endpoint", type: "api", severity: "error", timestamp: "2026-05-17 21:45:00", ip: "34.0.0.1" },
  { id: "10", action: "Admin permission change", actor: "superadmin@storezen.pk", target: "admin@storezen.pk", type: "security", severity: "warning", timestamp: "2026-05-17 16:30:00" },
];

const SEVERITY_META: Record<string, { icon: React.ElementType; color: string }> = {
  info: { icon: Info, color: "text-blue-400" },
  warning: { icon: AlertTriangle, color: "text-amber-400" },
  error: { icon: AlertTriangle, color: "text-red-400" },
};

const TYPE_META: Record<string, { icon: React.ElementType; color: string }> = {
  auth: { icon: Shield, color: "text-violet-400" },
  admin: { icon: User, color: "text-blue-400" },
  system: { icon: Activity, color: "text-emerald-400" },
  security: { icon: AlertTriangle, color: "text-red-400" },
  api: { icon: Settings, color: "text-amber-400" },
};

const SEVERITY_FILTERS = ["all", "info", "warning", "error"] as const;
const TYPE_FILTERS = ["all", "auth", "admin", "system", "security", "api"] as const;

export default function LogsPage() {
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState<string>("all");
  const [type, setType] = useState<string>("all");

  const filtered = LOGS.filter((log) => {
    if (severity !== "all" && log.severity !== severity) return false;
    if (type !== "all" && log.type !== type) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!log.action.toLowerCase().includes(q) && !log.actor.toLowerCase().includes(q) && !log.target.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">System Logs</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Audit trail of platform events and activities</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50">
            <Download className="h-4 w-4" />
            Export Logs
          </button>
          <button className="p-2 hover:bg-zinc-800 rounded-lg transition-colors">
            <RefreshCw className="h-4 w-4 text-zinc-400" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-lg bg-zinc-800 border border-zinc-700 pl-9 pr-3 text-sm text-zinc-300 placeholder-zinc-500 outline-none focus:border-zinc-600"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            {SEVERITY_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setSeverity(s)}
                className={cn("px-2.5 py-1 text-xs font-medium rounded", severity === s ? "bg-zinc-800 text-zinc-200" : "text-zinc-500 hover:text-zinc-300")}
              >
                {s === "all" ? "All" : s}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn("px-2.5 py-1 text-xs font-medium rounded", type === t ? "bg-zinc-800 text-zinc-200" : "text-zinc-500 hover:text-zinc-300")}
              >
                {t === "all" ? "All" : t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Severity</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Type</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Action</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Actor</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Target</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {filtered.map((log) => {
              const sev = SEVERITY_META[log.severity];
              const typ = TYPE_META[log.type];
              const SevIcon = sev.icon;
              const TypIcon = typ.icon;
              return (
                <tr key={log.id} className="hover:bg-zinc-800/30">
                  <td className="px-4 py-3">
                    <SevIcon className={cn("h-4 w-4", sev.color)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <TypIcon className={cn("h-3.5 w-3.5", typ.color)} />
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{log.type}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-200">{log.action}</td>
                  <td className="px-4 py-3">
                    <span className="text-zinc-400">{log.actor}</span>
                    {log.ip && <span className="text-zinc-600 ml-1 text-[10px]">({log.ip})</span>}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{log.target}</td>
                  <td className="px-4 py-3 text-right text-zinc-500 font-mono text-xs">{log.timestamp}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-zinc-500">No log entries match your filters</div>
        )}
      </div>
    </div>
  );
}
