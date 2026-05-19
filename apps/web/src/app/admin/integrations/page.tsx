"use client";

import { useState, useCallback } from "react";
import { Cable, Truck, MessageCircle, Mail, Globe, RefreshCw, CheckCircle, XCircle, AlertTriangle, Settings, ExternalLink, Plug, PlugZap, Power, PowerOff, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

type IntegrationItem = {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  status: "connected" | "error" | "disconnected" | "degraded";
  lastSync: string;
  version: string;
};

const INITIAL: IntegrationItem[] = [
  { id: "postex", name: "PostEx", description: "Shipping & logistics partner", icon: Truck, status: "connected", lastSync: "2 min ago", version: "v2.1.0" },
  { id: "whatsapp", name: "WhatsApp Business", description: "Customer messaging & notifications", icon: MessageCircle, status: "connected", lastSync: "5 min ago", version: "v3.0.1" },
  { id: "email", name: "SMTP Mailer", description: "Transactional emails", icon: Mail, status: "degraded", lastSync: "1 hour ago", version: "v1.5.0" },
  { id: "stripe", name: "Stripe", description: "Payment processing", icon: Globe, status: "connected", lastSync: "1 min ago", version: "v2.3.0" },
  { id: "jazcash", name: "JazzCash", description: "Mobile wallet payments", icon: Globe, status: "disconnected", lastSync: "3 days ago", version: "v1.0.0" },
  { id: "easypaisa", name: "EasyPaisa", description: "Mobile wallet payments", icon: Globe, status: "disconnected", lastSync: "3 days ago", version: "v1.0.0" },
  { id: "webhook", name: "Webhooks", description: "Outbound event webhooks", icon: Cable, status: "error", lastSync: "failed", version: "v1.2.0" },
];

const STATUS_META: Record<string, { label: string; color: string }> = {
  connected: { label: "Connected", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  error: { label: "Error", color: "bg-red-500/10 text-red-400 border-red-500/20" },
  disconnected: { label: "Disconnected", color: "bg-zinc-800 text-zinc-500 border-zinc-700" },
  degraded: { label: "Degraded", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
};

function ActionBtn({ label, icon: Icon, onClick, variant }: { label: string; icon: React.ElementType; onClick: () => void; variant?: "primary" | "danger" | "ghost" }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
        variant === "danger" ? "bg-red-500/10 text-red-400 hover:bg-red-500/20" :
        variant === "primary" ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20" :
        "bg-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState(INITIAL);
  const [syncing, setSyncing] = useState<string | null>(null);

  const toggleConnection = useCallback((id: string) => {
    setIntegrations((prev) => prev.map((i) => {
      if (i.id !== id) return i;
      const newStatus = i.status === "disconnected" ? "connected" : "disconnected";
      return { ...i, status: newStatus, lastSync: "just now" };
    }));
  }, []);

  const retry = useCallback((id: string) => {
    setSyncing(id);
    setTimeout(() => {
      setIntegrations((prev) => prev.map((i) => {
        if (i.id !== id) return i;
        return { ...i, status: "connected", lastSync: "just now" };
      }));
      setSyncing(null);
    }, 800);
  }, []);

  const refreshAll = useCallback(() => {
    setIntegrations((prev) => prev.map((i) => ({ ...i, lastSync: "refreshing..." })));
    setTimeout(() => {
      setIntegrations((prev) => prev.map((i) => ({ ...i, lastSync: "just now" })));
    }, 1200);
  }, []);

  const statusCounts = {
    connected: integrations.filter((i) => i.status === "connected").length,
    issues: integrations.filter((i) => i.status === "error" || i.status === "degraded").length,
    disconnected: integrations.filter((i) => i.status === "disconnected").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
            <Cable className="h-5 w-5 text-blue-400" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Integrations</h1>
            <p className="mt-0.5 text-sm text-zinc-500">{integrations.length} services · {statusCounts.connected} connected</p>
          </div>
        </div>
        <button onClick={refreshAll} className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50 transition-colors">
          <RefreshCw className="h-4 w-4" />
          Refresh All
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Connected</span>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">{statusCounts.connected}</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Issues</span>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">{statusCounts.issues}</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="h-4 w-4 text-zinc-500" />
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Disconnected</span>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">{statusCounts.disconnected}</p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {integrations.map((integration) => {
          const meta = STATUS_META[integration.status];
          const Icon = integration.icon;
          const isOff = integration.status === "disconnected";
          const hasIssue = integration.status === "error" || integration.status === "degraded";
          return (
            <div key={integration.id} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 hover:bg-zinc-900/80 transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-lg border transition-colors",
                    isOff ? "bg-zinc-800/50 border-zinc-700" :
                    hasIssue ? "bg-amber-500/5 border-amber-500/20" :
                    "bg-emerald-500/5 border-emerald-500/20"
                  )}>
                    <Icon className={cn(
                      "h-5 w-5",
                      isOff ? "text-zinc-600" : hasIssue ? "text-amber-400" : "text-emerald-400"
                    )} />
                  </div>
                  <div>
                    <h3 className="font-medium text-zinc-200">{integration.name}</h3>
                    <p className="text-xs text-zinc-500">{integration.description}</p>
                  </div>
                </div>
                <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide border", meta.color)}>
                  {meta.label}
                </span>
              </div>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <RefreshCw className={cn("h-3 w-3", syncing === integration.id && "animate-spin")} />
                  <span>{syncing === integration.id ? "Syncing..." : `Last sync: ${integration.lastSync}`}</span>
                  <span className="text-zinc-600">|</span>
                  <span>{integration.version}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isOff ? (
                    <ActionBtn label="Connect" icon={Plug} onClick={() => toggleConnection(integration.id)} variant="primary" />
                  ) : hasIssue ? (
                    <ActionBtn label="Retry" icon={RotateCcw} onClick={() => retry(integration.id)} />
                  ) : (
                    <ActionBtn label="Disconnect" icon={PowerOff} onClick={() => toggleConnection(integration.id)} variant="danger" />
                  )}
                  <ActionBtn label="Config" icon={Settings} onClick={() => {}} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
