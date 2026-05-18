"use client";

import { useState, useEffect, useCallback } from "react";
import { Eye, MousePointerClick, ShoppingCart, CreditCard, DollarSign, Users, TrendingDown, Package, Activity } from "lucide-react";
import { authFetch } from "@/lib/api";
import { formatCurrency, cn } from "@/lib/utils";
import { useSocket } from "@/hooks/use-socket";

// ── Types ──
interface FunnelStep {
  step: string;
  count: number;
  dropoff: number;
  conversion: number;
}

interface ProductAnalytics {
  id: string;
  name: string;
  views: number;
  carts: number;
  purchases: number;
}

interface LiveVisitors {
  total: number;
  products: Record<string, number>;
}

interface AnalyticsSummary {
  rangeDays: number;
  sessions: number;
  productViews: number;
  addToCarts: number;
  checkouts: number;
  ordersPlaced: number;
  revenue: number;
  orderConversion: number;
  addToCartRate: number;
  checkoutConversion: number;
  dataSource: string;
}

const STEP_LABELS: Record<string, string> = {
  page_view: "Visitors",
  product_view: "Product Views",
  add_to_cart: "Add to Cart",
  begin_checkout: "Checkout",
  purchase: "Purchased",
};

const STEP_ICONS: Record<string, typeof Eye> = {
  page_view: Eye,
  product_view: Eye,
  add_to_cart: ShoppingCart,
  begin_checkout: CreditCard,
  purchase: DollarSign,
};

function FunnelBar({ step, max }: { step: FunnelStep; max: number }) {
  const Icon = STEP_ICONS[step.step] || Activity;
  const pct = max > 0 ? (step.count / max) * 100 : 0;
  const color =
    step.step === "page_view" ? "bg-blue-500" :
    step.step === "product_view" ? "bg-sky-500" :
    step.step === "add_to_cart" ? "bg-amber-500" :
    step.step === "begin_checkout" ? "bg-orange-500" :
    "bg-emerald-500";
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100">
        <Icon className="h-4 w-4 text-zinc-500" />
      </div>
      <div className="flex-1 space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-700">{STEP_LABELS[step.step] || step.step}</span>
          <span className="font-semibold text-zinc-900 tabular-nums">{step.count.toLocaleString()}</span>
        </div>
        <div className="h-2 rounded-full bg-zinc-100">
          <div className={cn("h-2 rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
        </div>
        {step.dropoff > 0 && (
          <p className="flex items-center gap-1 text-[10px] text-red-400">
            <TrendingDown className="h-3 w-3" />
            {step.dropoff.toFixed(0)}% drop
          </p>
        )}
      </div>
    </div>
  );
}

// ── Main Page ──
export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"24h" | "7d" | "30d" | "90d">("30d");
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [funnel, setFunnel] = useState<FunnelStep[]>([]);
  const [products, setProducts] = useState<ProductAnalytics[]>([]);
  const [live, setLive] = useState<LiveVisitors>({ total: 0, products: {} });
  const [loading, setLoading] = useState(true);

  const hoursMap = { "24h": 24, "7d": 168, "30d": 720, "90d": 2160 };
  const daysMap = { "24h": 1, "7d": 7, "30d": 30, "90d": 90 };

  const { on } = useSocket();

  const fetchData = useCallback(async () => {
    const h = hoursMap[period];
    const d = daysMap[period];
    const [analyticsRes, funnelRes, productsRes, liveRes] = await Promise.all([
      authFetch(`/stores/my/analytics?days=${d}`).catch(() => null),
      authFetch(`/events/funnel?hours=${h}`).catch(() => null),
      authFetch(`/events/products?hours=${h}`).catch(() => null),
      authFetch("/events/live").catch(() => null),
    ]);
    if (analyticsRes) setSummary((analyticsRes as any).summary ?? null);
    if (funnelRes) setFunnel((funnelRes as any).funnel ?? []);
    if (productsRes) setProducts((productsRes as any).products ?? []);
    if (liveRes) setLive(liveRes as LiveVisitors);
    setLoading(false);
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-refresh on Socket.IO events
  useEffect(() => {
    if (!on) return;
    const unsub = on("activity_feed", () => fetchData());
    return () => unsub?.();
  }, [on, fetchData]);

  // Refresh live visitors every 15s
  useEffect(() => {
    const iv = setInterval(() => {
      authFetch("/events/live").then((r) => setLive(r as LiveVisitors)).catch(() => {});
    }, 15000);
    return () => clearInterval(iv);
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-32 animate-pulse rounded-lg bg-zinc-200" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-200" />
          ))}
        </div>
      </div>
    );
  }

  const hasNoData = !summary || summary.sessions === 0;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Analytics</h1>
          <p className="text-xs text-zinc-500">
            {summary?.dataSource === "estimated" ? "Estimated data (no events tracked yet)" : "Last " + period}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Live visitors badge */}
          {live.total > 0 && (
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {live.total} live
            </div>
          )}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600"
          >
            <option value="24h">24 hours</option>
            <option value="7d">7 days</option>
            <option value="30d">30 days</option>
            <option value="90d">90 days</option>
          </select>
        </div>
      </div>

      {hasNoData ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Eye className="mb-3 h-10 w-10 text-zinc-300" />
          <p className="text-sm font-medium text-zinc-500">No analytics data yet</p>
          <p className="mt-1 text-xs text-zinc-400">
            Data appears after visitors browse your store
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Metric cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <MetricCard icon={Eye} label="Sessions" value={summary!.sessions.toLocaleString()} color="blue" />
            <MetricCard icon={MousePointerClick} label="Product Views" value={summary!.productViews.toLocaleString()} color="sky" />
            <MetricCard icon={ShoppingCart} label="Add to Cart" value={summary!.addToCarts.toLocaleString()} color="amber" />
            <MetricCard icon={CreditCard} label="Checkouts" value={summary!.checkouts.toLocaleString()} color="orange" />
            <MetricCard icon={DollarSign} label="Revenue" value={formatCurrency(summary!.revenue)} color="emerald" />
          </div>

          {/* Conversion row */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Funnel */}
            <div className="rounded-xl border border-zinc-100 bg-white p-5 lg:col-span-2">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">Funnel</h3>
              <div className="space-y-4">
                {funnel.map((step) => (
                  <FunnelBar key={step.step} step={step} max={funnel[0]?.count ?? 1} />
                ))}
              </div>
            </div>

            {/* Conversion cards */}
            <div className="space-y-3">
              <div className="rounded-xl border border-zinc-100 bg-white p-5">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">Conversion</h3>
                <div className="space-y-3">
                  <ConvRow label="Visit → Cart" value={summary!.addToCartRate} />
                  <ConvRow label="Cart → Checkout" value={summary!.checkoutConversion} />
                  <ConvRow label="Visit → Order" value={summary!.orderConversion} />
                </div>
              </div>

              {/* Orders card */}
              <div className="rounded-xl border border-zinc-100 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-zinc-500">Orders Placed</p>
                    <p className="mt-1 text-2xl font-bold text-zinc-900">{summary!.ordersPlaced}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100">
                    <ShoppingCart className="h-6 w-6 text-emerald-600" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Product ranking */}
          <div className="rounded-xl border border-zinc-100 bg-white p-5">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Popular Products
            </h3>
            {products.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-400">No product data yet</p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {products.map((p, i) => (
                  <div key={p.id} className="flex items-center gap-3 py-2.5 text-xs">
                    <span className="w-5 font-medium text-zinc-400">#{i + 1}</span>
                    <span className="flex-1 truncate font-medium text-zinc-900">{p.name}</span>
                    <span className="tabular-nums text-zinc-500">{p.views} views</span>
                    <span className="tabular-nums text-zinc-500">{p.carts} carts</span>
                    <span className="tabular-nums font-medium text-emerald-600">{p.purchases} sold</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ──

function MetricCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    blue: "bg-blue-100 text-blue-600",
    sky: "bg-sky-100 text-sky-600",
    amber: "bg-amber-100 text-amber-600",
    orange: "bg-orange-100 text-orange-600",
    emerald: "bg-emerald-100 text-emerald-600",
  };
  return (
    <div className="rounded-xl border border-zinc-100 bg-white p-4">
      <div className="flex items-center justify-between">
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", colors[color] || colors.blue)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-lg font-bold text-zinc-900 tabular-nums">{value}</p>
      <p className="text-[11px] text-zinc-500">{label}</p>
    </div>
  );
}

function ConvRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-zinc-600">{label}</span>
      <span className="text-sm font-semibold text-zinc-900 tabular-nums">
        {(value * 100).toFixed(1)}%
      </span>
    </div>
  );
}
