"use client";

import { useState } from "react";
import { BarChart3, TrendingUp, ShoppingCart, Users, Store, DollarSign, ArrowUpRight, ArrowDownRight, Download, Calendar, Activity } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from "recharts";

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

const monthlyRevenue = [
  { month: "Jan", revenue: 1200000, orders: 2100 },
  { month: "Feb", revenue: 1450000, orders: 2350 },
  { month: "Mar", revenue: 1380000, orders: 2200 },
  { month: "Apr", revenue: 1620000, orders: 2580 },
  { month: "May", revenue: 1580000, orders: 2450 },
  { month: "Jun", revenue: 1890000, orders: 2820 },
  { month: "Jul", revenue: 1750000, orders: 2650 },
  { month: "Aug", revenue: 2100000, orders: 3100 },
  { month: "Sep", revenue: 1980000, orders: 2950 },
  { month: "Oct", revenue: 2250000, orders: 3400 },
  { month: "Nov", revenue: 2450000, orders: 3842 },
  { month: "Dec", revenue: 2320000, orders: 3600 },
];

const weeklyOrders = [
  { day: "Mon", orders: 420 },
  { day: "Tue", orders: 380 },
  { day: "Wed", orders: 510 },
  { day: "Thu", orders: 470 },
  { day: "Fri", orders: 590 },
  { day: "Sat", orders: 650 },
  { day: "Sun", orders: 530 },
];

const TOP_STORES: TopStore[] = [
  { rank: 1, name: "Trends Fashion", revenue: 342000, orders: 523, conversion: 4.2 },
  { rank: 2, name: "Electro Hub", revenue: 281000, orders: 412, conversion: 3.8 },
  { rank: 3, name: "Home Decor PK", revenue: 195000, orders: 298, conversion: 4.5 },
  { rank: 4, name: "Books & Co", revenue: 142000, orders: 234, conversion: 3.1 },
  { rank: 5, name: "Sports Direct", revenue: 98000, orders: 167, conversion: 2.9 },
];

const RANGES = ["7d", "30d", "90d", "1y"];

function ChartTooltip({ active, payload, label, formatter }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 shadow-xl">
      <p className="mb-1.5 text-xs font-semibold text-zinc-400">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-xs font-medium" style={{ color: entry.color }}>
          {entry.name}: {formatter ? formatter(entry.value) : entry.value.toLocaleString()}
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [range, setRange] = useState("30d");

  const currentMetric = monthlyRevenue[monthlyRevenue.length - 1];
  const prevMetric = monthlyRevenue[monthlyRevenue.length - 2];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <BarChart3 className="h-5 w-5 text-emerald-400" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Platform Analytics</h1>
            <p className="mt-0.5 text-sm text-zinc-500">Platform-wide KPIs and growth metrics</p>
          </div>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue Trend - Line Chart */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">Revenue Trend</h2>
            <span className="text-xs text-zinc-500">vs prev: <span className="text-emerald-400">+{(currentMetric && prevMetric ? ((currentMetric.revenue - prevMetric.revenue) / prevMetric.revenue * 100) : 0).toFixed(1)}%</span></span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue}>
                <defs>
                  <linearGradient id="adminRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                <Tooltip content={<ChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" strokeWidth={2} fill="url(#adminRevenueGrad)" dot={false} activeDot={{ r: 4, fill: "#10b981" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Volume - Bar Chart */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">Order Volume</h2>
            <span className="text-xs text-zinc-500">This week</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyOrders}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="orders" name="Orders" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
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

      {/* Monthly Revenue vs Orders comparison */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-100">Revenue vs Orders</h2>
          <span className="text-xs text-zinc-500">12-month overview</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Line yAxisId="left" type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#3b82f6" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
