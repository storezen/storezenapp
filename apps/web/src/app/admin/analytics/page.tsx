"use client";

import { useState } from "react";
import { BarChart3, TrendingUp, ShoppingCart, Users, Store, DollarSign, ArrowUpRight, ArrowDownRight, Download, Calendar } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

type MetricCard = {
  label: string;
  value: string;
  change: string;
  positive: boolean;
  icon: React.ElementType;
};

type TopStore = {
  rank: number;
  name: string;
  revenue: number;
  orders: number;
  conversion: number;
};

const METRICS: MetricCard[] = [
  { label: "GMV (30d)", value: formatCurrency(2450000), change: "+18.2%", positive: true, icon: DollarSign },
  { label: "Total Orders", value: "3,842", change: "+12.5%", positive: true, icon: ShoppingCart },
  { label: "Avg Order Value", value: formatCurrency(638), change: "+5.1%", positive: true, icon: TrendingUp },
  { label: "Conversion Rate", value: "3.8%", change: "-0.4%", positive: false, icon: Users },
  { label: "Active Stores", value: "270", change: "+8", positive: true, icon: Store },
  { label: "New Users", value: "1,240", change: "+22.3%", positive: true, icon: Users },
];

const TOP_STORES: TopStore[] = [
  { rank: 1, name: "Trends Fashion", revenue: 342000, orders: 523, conversion: 4.2 },
  { rank: 2, name: "Electro Hub", revenue: 281000, orders: 412, conversion: 3.8 },
  { rank: 3, name: "Home Decor PK", revenue: 195000, orders: 298, conversion: 4.5 },
  { rank: 4, name: "Books & Co", revenue: 142000, orders: 234, conversion: 3.1 },
  { rank: 5, name: "Sports Direct", revenue: 98000, orders: 167, conversion: 2.9 },
];

const RANGES = ["7d", "30d", "90d", "1y"];

export default function AnalyticsPage() {
  const [range, setRange] = useState("30d");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Platform Analytics</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Platform-wide KPIs and growth metrics</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                  range === r ? "bg-zinc-800 text-zinc-200" : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <button className="p-2 hover:bg-zinc-800 rounded-lg transition-colors">
            <Download className="h-4 w-4 text-zinc-400" />
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {METRICS.map((m) => (
          <div key={m.label} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{m.label}</span>
              <m.icon className="h-4 w-4 text-zinc-500" />
            </div>
            <p className="text-lg font-extrabold text-zinc-100">{m.value}</p>
            <div className={cn("flex items-center gap-1 mt-1 text-xs", m.positive ? "text-emerald-400" : "text-red-400")}>
              {m.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              <span>{m.change}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Placeholder */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-bold text-zinc-100 mb-4">Revenue Trend</h2>
          <div className="flex items-end justify-between gap-1 h-40">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-emerald-500/30 hover:bg-emerald-500/50 transition-colors"
                  style={{ height: `${30 + Math.random() * 70}%` }}
                />
                <span className="text-[10px] text-zinc-600">{["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-bold text-zinc-100 mb-4">Order Volume</h2>
          <div className="flex items-end justify-between gap-1 h-40">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-blue-500/30 hover:bg-blue-500/50 transition-colors"
                  style={{ height: `${40 + Math.random() * 60}%` }}
                />
                <span className="text-[10px] text-zinc-600">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Stores */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800">
          <h2 className="text-base font-bold text-zinc-100">Top Performing Stores</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">#</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Store</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-zinc-500">Revenue</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-zinc-500">Orders</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-zinc-500">Conversion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {TOP_STORES.map((s) => (
              <tr key={s.rank} className="hover:bg-zinc-800/30">
                <td className="px-5 py-3">
                  <span className={cn(
                    "inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold",
                    s.rank === 1 ? "bg-amber-500/20 text-amber-400" :
                    s.rank === 2 ? "bg-zinc-500/20 text-zinc-400" :
                    s.rank === 3 ? "bg-orange-500/20 text-orange-400" :
                    "bg-zinc-800 text-zinc-500"
                  )}>
                    {s.rank}
                  </span>
                </td>
                <td className="px-5 py-3 font-medium text-zinc-200">{s.name}</td>
                <td className="px-5 py-3 text-right font-medium text-zinc-200">{formatCurrency(s.revenue)}</td>
                <td className="px-5 py-3 text-right text-zinc-400">{s.orders}</td>
                <td className="px-5 py-3 text-right text-zinc-400">{s.conversion}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
