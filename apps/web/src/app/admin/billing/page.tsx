"use client";

import { useState } from "react";
import { DollarSign, TrendingUp, Users, Store, Download, RefreshCw, Search, ArrowUpRight, ArrowDownRight, CreditCard, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";

type PlanData = { name: string; stores: number; revenue: number; growth: number };
type Invoice = { id: string; store: string; plan: string; amount: number; status: "paid" | "pending" | "failed" | "refunded"; date: string };

const MOCK_PLANS: PlanData[] = [
  { name: "Free", stores: 124, revenue: 0, growth: 0 },
  { name: "Starter", stores: 89, revenue: 89000, growth: 12.5 },
  { name: "Growth", stores: 45, revenue: 225000, growth: 28.3 },
  { name: "Enterprise", stores: 12, revenue: 180000, growth: 8.1 },
];

const MOCK_INVOICES: Invoice[] = [
  { id: "INV-001", store: "Trends Fashion", plan: "Growth", amount: 5000, status: "paid", date: "2026-05-15" },
  { id: "INV-002", store: "Electro Hub", plan: "Starter", amount: 2500, status: "paid", date: "2026-05-14" },
  { id: "INV-003", store: "Home Decor", plan: "Enterprise", amount: 15000, status: "pending", date: "2026-05-13" },
  { id: "INV-004", store: "Books & Co", plan: "Growth", amount: 5000, status: "failed", date: "2026-05-12" },
  { id: "INV-005", store: "Sports Direct", plan: "Starter", amount: 2500, status: "paid", date: "2026-05-11" },
  { id: "INV-006", store: "Organic Oasis", plan: "Growth", amount: 5000, status: "paid", date: "2026-05-10" },
  { id: "INV-007", store: "Fashion Hub", plan: "Starter", amount: 2500, status: "refunded", date: "2026-05-09" },
  { id: "INV-008", store: "Gadget World", plan: "Enterprise", amount: 15000, status: "paid", date: "2026-05-08" },
];

const mrrHistory = [
  { month: "Dec", mrr: 380000, subscribers: 120 },
  { month: "Jan", mrr: 410000, subscribers: 132 },
  { month: "Feb", mrr: 395000, subscribers: 128 },
  { month: "Mar", mrr: 450000, subscribers: 140 },
  { month: "Apr", mrr: 470000, subscribers: 146 },
  { month: "May", mrr: 494000, subscribers: 146 },
];

const STATUS_META: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  paid: { label: "Paid", icon: CheckCircle2, color: "bg-emerald-500/10 text-emerald-400" },
  pending: { label: "Pending", icon: Clock, color: "bg-amber-500/10 text-amber-400" },
  failed: { label: "Failed", icon: AlertCircle, color: "bg-red-500/10 text-red-400" },
  refunded: { label: "Refunded", icon: AlertCircle, color: "bg-zinc-800 text-zinc-400" },
};

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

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

export default function BillingPage() {
  const [search, setSearch] = useState("");
  const totalMRR = MOCK_PLANS.reduce((s, p) => s + p.revenue, 0);
  const activeSubscriptions = MOCK_PLANS.reduce((s, p) => s + p.stores, 0);

  const paidPlans = MOCK_PLANS.filter((p) => p.revenue > 0);
  const pieData = paidPlans.map((p) => ({ name: p.name, value: p.revenue }));

  const filteredInvoices = MOCK_INVOICES.filter((inv) =>
    inv.store.toLowerCase().includes(search.toLowerCase()) || inv.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <CreditCard className="h-5 w-5 text-emerald-400" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Billing</h1>
            <p className="mt-0.5 text-sm text-zinc-500">Revenue: {formatCurrency(totalMRR)}/mo</p>
          </div>
        </div>
        <button className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50 transition-colors">
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Monthly MRR</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">{formatCurrency(totalMRR)}</p>
          <div className="flex items-center gap-1 mt-1 text-xs text-emerald-400">
            <ArrowUpRight className="h-3 w-3" />
            <span>+12.4% vs last month</span>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Subscriptions</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">{activeSubscriptions}</p>
          <p className="mt-1 text-xs text-zinc-500">total stores</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Churn Rate</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">3.2%</p>
          <div className="flex items-center gap-1 mt-1 text-xs text-red-400">
            <ArrowDownRight className="h-3 w-3" />
            <span>+0.8% vs last month</span>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Failed Payments</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-400">
              <Store className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100">{MOCK_INVOICES.filter((i) => i.status === "failed").length}</p>
          <p className="mt-1 text-xs text-zinc-500">needs attention</p>
        </div>
      </div>

      {/* MRR Trend + Revenue Pie */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">MRR Trend</h2>
            <span className="text-xs text-zinc-500">6 months</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mrrHistory}>
                <defs>
                  <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
                <Area type="monotone" dataKey="mrr" name="MRR" stroke="#10b981" strokeWidth={2} fill="url(#mrrGrad)" dot={false} activeDot={{ r: 4, fill: "#10b981" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="mb-4 text-sm font-bold text-zinc-100">Revenue by Plan</h2>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={44} outerRadius={64} paddingAngle={3} dataKey="value">
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip formatter={(v: number) => formatCurrency(v)} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-1.5">
            {paidPlans.map((p, i) => (
              <div key={p.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                  <span className="text-zinc-400">{p.name}</span>
                </div>
                <span className="text-zinc-200 font-medium">{formatCurrency(p.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plan Distribution */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800">
          <h2 className="text-base font-bold text-zinc-100">Plan Distribution</h2>
        </div>
        <div className="p-5">
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MOCK_PLANS} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#a1a1aa" }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="stores" name="Stores" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Invoices */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">Invoices</h2>
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search invoices..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 rounded-lg bg-zinc-800 border border-zinc-700 pl-9 pr-3 text-sm text-zinc-300 placeholder-zinc-500 outline-none focus:border-zinc-600"
            />
          </div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Invoice</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Store</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Plan</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-zinc-500">Amount</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Status</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-zinc-500">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {filteredInvoices.map((inv) => {
              const meta = STATUS_META[inv.status];
              const Icon = meta.icon;
              return (
                <tr key={inv.id} className="hover:bg-zinc-800/30">
                  <td className="px-5 py-3 font-mono text-xs text-zinc-400">{inv.id}</td>
                  <td className="px-5 py-3 font-medium text-zinc-200">{inv.store}</td>
                  <td className="px-5 py-3 text-zinc-400">{inv.plan}</td>
                  <td className="px-5 py-3 text-right font-medium text-zinc-200">{formatCurrency(inv.amount)}</td>
                  <td className="px-5 py-3">
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", meta.color)}>
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-500">{inv.date}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
