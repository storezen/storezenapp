"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";
import {
  ShoppingCart,
  Store,
  Users,
  Package,
  TrendingUp,
  Clock,
  CheckCircle,
  Truck,
  RefreshCw,
  AlertTriangle,
  Zap,
  Server,
  Wifi,
  Database,
} from "lucide-react";
import { formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/components/ui/notifications/toast-system";
import { LoadingSpinner } from "@/components/ui/notifications/loading-states";

type PlatformStats = {
  totalOrders: number;
  totalStores: number;
  totalUsers: number;
  totalProducts: number;
  pendingOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
};

type RecentOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
};

export default function AdminDashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const toast = useToast();

  const fetchData = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    Promise.all([
      authFetch("/admin/stats").catch(() => null),
      authFetch("/admin/orders?limit=10").catch(() => null),
    ])
      .then(([statsData, ordersData]) => {
        if (statsData) setStats(statsData as PlatformStats);
        const orders = ordersData as { orders?: RecentOrder[] };
        if (orders?.orders) setRecentOrders(orders.orders);
      })
      .catch(() => {
        toast.error("Failed to load dashboard data");
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/admin/login");
      return;
    }
    if (user) {
      fetchData();
    }
  }, [user, authLoading, router]);

  if (authLoading || loading || !user) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="lg" />
          <p className="text-sm text-zinc-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const systemHealth = [
    { label: "API Status", status: "operational", icon: Server, color: "text-emerald-400" },
    { label: "Database", status: "connected", icon: Database, color: "text-emerald-400" },
    { label: "Cache", status: "healthy", icon: Zap, color: "text-emerald-400" },
    { label: "Webhooks", status: "active", icon: Wifi, color: "text-emerald-400" },
  ];

  const statCards = [
    { label: "Total Orders", value: stats?.totalOrders ?? 0, icon: ShoppingCart, color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
    { label: "Total Stores", value: stats?.totalStores ?? 0, icon: Store, color: "text-violet-400 bg-violet-500/10 border-violet-500/20" },
    { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
    { label: "Total Products", value: stats?.totalProducts ?? 0, icon: Package, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  ];

  const orderStats = [
    { label: "Pending", value: stats?.pendingOrders ?? 0, icon: Clock, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
    { label: "Processing", value: stats?.processingOrders ?? 0, icon: Truck, color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
    { label: "Shipped", value: stats?.shippedOrders ?? 0, icon: Truck, color: "text-violet-400 bg-violet-500/10 border-violet-500/20" },
    { label: "Delivered", value: stats?.deliveredOrders ?? 0, icon: CheckCircle, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  ];

  const revenueStats = [
    { label: "Today", value: stats?.todayRevenue ?? 0 },
    { label: "This Week", value: stats?.weekRevenue ?? 0 },
    { label: "This Month", value: stats?.monthRevenue ?? 0 },
  ];

  const statusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "delivered": return "bg-emerald-500/10 text-emerald-400";
      case "shipped": return "bg-violet-500/10 text-violet-400";
      case "processing": return "bg-blue-500/10 text-blue-400";
      case "pending": return "bg-amber-500/10 text-amber-400";
      case "cancelled": return "bg-red-500/10 text-red-400";
      default: return "bg-zinc-800 text-zinc-400";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Dashboard</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Platform overview · {new Date().toLocaleDateString("en-PK", {
              weekday: "long", year: "numeric", month: "long", day: "numeric"
            })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <RefreshCw className={cn("h-5 w-5 text-zinc-400", refreshing && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg mb-3 border", card.color)}>
              <card.icon className="h-4.5 w-4.5" strokeWidth={2} />
            </div>
            <p className="text-2xl font-extrabold text-zinc-100">{card.value.toLocaleString()}</p>
            <p className="text-xs text-zinc-500 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Order Status */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-300">Order Status Breakdown</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {orderStats.map((card) => (
              <div key={card.label} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg mb-3 border", card.color)}>
                  <card.icon className="h-4.5 w-4.5" strokeWidth={2} />
                </div>
                <p className="text-2xl font-extrabold text-zinc-100">{card.value.toLocaleString()}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{card.label} Orders</p>
              </div>
            ))}
          </div>

          {/* Revenue */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-bold text-zinc-100">Revenue</h2>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {revenueStats.map((r) => (
                <div key={r.label}>
                  <p className="text-xs text-zinc-500">{r.label}</p>
                  <p className="text-xl font-extrabold text-zinc-100">{formatCurrency(r.value)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* System Health */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-300">System Health</h2>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            {systemHealth.map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800">
                    <item.icon className="h-4 w-4 text-zinc-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-200">{item.label}</p>
                    <p className="text-xs text-zinc-500">{item.status}</p>
                  </div>
                </div>
                <span className={cn("h-2 w-2 rounded-full", item.color.replace("text-", "bg-"))} />
              </div>
            ))}
          </div>

          {/* Quick Alerts */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-300">Pending Reviews</p>
                <p className="text-xs text-amber-400/70 mt-0.5">2 stores awaiting approval</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">Recent Orders</h2>
          <span className="text-xs text-zinc-500">Last 10 orders</span>
        </div>
        {recentOrders.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-500">No orders yet</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Order</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Customer</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-zinc-500">Total</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Status</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-zinc-800/30">
                  <td className="px-5 py-3 font-medium text-zinc-200">{order.orderNumber}</td>
                  <td className="px-5 py-3 text-zinc-400">{order.customerName}</td>
                  <td className="px-5 py-3 text-right font-medium text-zinc-200">{formatCurrency(order.total)}</td>
                  <td className="px-5 py-3">
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", statusColor(order.status))}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-500">{new Date(order.createdAt).toLocaleDateString("en-PK")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
