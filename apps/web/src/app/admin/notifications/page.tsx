"use client";

import { useState, useCallback, useEffect } from "react";
import { Bell, AlertTriangle, CheckCircle, Info, X, RefreshCw, Shield, Zap, Wifi, Server, Settings, Store, User, CreditCard, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type NotificationItem = {
  id: string;
  type: "alert" | "success" | "info" | "warning";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionable?: boolean;
  actionLabel?: string;
  actionHref?: string;
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  { id: "1", type: "alert", title: "Store Approval Required", message: "Trends Fashion has submitted documents for verification", timestamp: "2 min ago", read: false, actionable: true, actionLabel: "Review Store", actionHref: "/admin/stores" },
  { id: "2", type: "warning", title: "Payment Failed", message: "Invoice INV-004 for Books & Co has failed after 3 attempts", timestamp: "15 min ago", read: false },
  { id: "3", type: "success", title: "New Store Activated", message: "Organic Oasis store has been approved and activated", timestamp: "1 hour ago", read: false },
  { id: "4", type: "info", title: "System Update", message: "Platform will be updated to v2.4.1 at 3:00 AM", timestamp: "2 hours ago", read: true },
  { id: "5", type: "alert", title: "High Error Rate", message: "API error rate spiked to 5.2% in the last 15 minutes", timestamp: "3 hours ago", read: true, actionable: true, actionLabel: "View Logs", actionHref: "/admin/logs" },
  { id: "6", type: "warning", title: "Subscription Expiring", message: "5 store subscriptions are expiring in the next 7 days", timestamp: "5 hours ago", read: true },
  { id: "7", type: "success", title: "Backup Complete", message: "Daily database backup completed successfully", timestamp: "6 hours ago", read: true },
  { id: "8", type: "info", title: "Integration Update", message: "PostEx integration has been updated with new rate cards", timestamp: "1 day ago", read: true },
];

const TYPE_META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  alert: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
  warning: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  success: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  info: { icon: Info, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
};

const FILTERS = ["all", "unread", "alert", "warning", "success", "info"] as const;

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [filter, setFilter] = useState<string>("all");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = filter === "all" ? notifications
    : filter === "unread" ? notifications.filter((n) => !n.read)
    : notifications.filter((n) => n.type === filter);

  const unreadCount = notifications.filter((n) => !n.read).length;

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function toggleRead(id: string) {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: !n.read } : n));
  }

  function removeItem(id: string) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }

  const refresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
            <Bell className="h-5 w-5 text-amber-400" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Notifications</h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50 transition-colors"
            >
              <CheckCircle className="h-4 w-4" />
              Mark All Read
            </button>
          )}
          <button onClick={refresh} className="p-2 hover:bg-zinc-800 rounded-lg transition-colors">
            <RefreshCw className={cn("h-4 w-4 text-zinc-400", refreshing && "animate-spin")} />
          </button>
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
              filter === f ? "bg-zinc-800 text-zinc-200" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
            )}
          >
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Bell className="h-12 w-12 text-zinc-600" strokeWidth={1.25} />
            <p className="mt-4 text-sm font-medium text-zinc-500">No notifications</p>
            <p className="mt-1 text-xs text-zinc-600">You&apos;re all caught up</p>
          </div>
        ) : (
          filtered.map((notif) => {
            const meta = TYPE_META[notif.type];
            const Icon = meta.icon;
            return (
              <div
                key={notif.id}
                className={cn(
                  "rounded-xl border p-4 transition-all",
                  notif.read
                    ? "border-zinc-800 bg-zinc-900/40"
                    : "border-zinc-700 bg-zinc-800/40"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg border shrink-0", meta.bg)}>
                    <Icon className={cn("h-4.5 w-4.5", meta.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={cn("text-sm", notif.read ? "text-zinc-300" : "text-zinc-100 font-medium")}>
                          {notif.title}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">{notif.message}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-zinc-600">{notif.timestamp}</span>
                        <button onClick={() => toggleRead(notif.id)} className="p-1 hover:bg-zinc-700 rounded">
                          {notif.read ? <Zap className="h-3.5 w-3.5 text-zinc-500" /> : <CheckCircle className="h-3.5 w-3.5 text-zinc-500" />}
                        </button>
                        <button onClick={() => removeItem(notif.id)} className="p-1 hover:bg-zinc-700 rounded">
                          <X className="h-3.5 w-3.5 text-zinc-500" />
                        </button>
                      </div>
                    </div>
                    {notif.actionable && notif.actionLabel && (
                      <button className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-[11px] font-semibold text-zinc-300 hover:bg-zinc-700 transition-colors">
                        {notif.actionLabel}
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  {!notif.read && <span className="h-2 w-2 rounded-full bg-blue-400 shrink-0 mt-2" />}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
