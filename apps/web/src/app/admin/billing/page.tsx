"use client";

import { useState } from "react";
import { DollarSign, TrendingUp, Users, Store, Download, RefreshCw, Search, Filter, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

type PlanData = {
  name: string;
  stores: number;
  revenue: number;
  growth: number;
};
type Invoice = {
  id: string;
  store: string;
  plan: string;
  amount: number;
  status: "paid" | "pending" | "failed" | "refunded";
  date: string;
};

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
];

const STATUS_META: Record<string, { color: string }> = {
  paid: { color: "bg-emerald-500/10 text-emerald-400" },
  pending: { color: "bg-amber-500/10 text-amber-400" },
  failed: { color: "bg-red-500/10 text-red-400" },
  refunded: { color: "bg-zinc-800 text-zinc-400" },
};

export default function BillingPage() {
  const [search, setSearch] = useState("");
  const totalMRR = MOCK_PLANS.reduce((s, p) => s + p.revenue, 0);
  const activeSubscriptions = MOCK_PLANS.reduce((s, p) => s + p.stores, 0);

  const filteredInvoices = MOCK_INVOICES.filter((inv) =>
    inv.store.toLowerCase().includes(search.toLowerCase()) ||
    inv.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Subscription & Billing</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Platform revenue and subscription management</p>
        </div>
        <button className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50">
          <Download className="h-4 w-4" />
          Export Report
        </button>
      </div>

      {/* KPI Cards */}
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
          <p className="mt-1 text-xs text-zinc-500">active paid plans</p>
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
          <p className="text-2xl font-extrabold text-zinc-100">3</p>
          <p className="mt-1 text-xs text-zinc-500">requires attention</p>
        </div>
      </div>

      {/* Plans Breakdown */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800">
          <h2 className="text-base font-bold text-zinc-100">Plan Distribution</h2>
        </div>
        <div className="p-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {MOCK_PLANS.map((plan) => (
            <div key={plan.name} className="rounded-lg border border-zinc-800 bg-zinc-800/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{plan.name}</p>
              <p className="text-xl font-extrabold text-zinc-100 mt-1">{plan.stores}</p>
              <p className="text-xs text-zinc-500">stores</p>
              {plan.revenue > 0 && (
                <div className="flex items-center gap-1 mt-2 text-xs text-emerald-400">
                  <ArrowUpRight className="h-3 w-3" />
                  <span>{plan.growth}% growth</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Invoices Table */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">Recent Invoices</h2>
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
            {filteredInvoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-zinc-800/30">
                <td className="px-5 py-3 font-mono text-xs text-zinc-400">{inv.id}</td>
                <td className="px-5 py-3 font-medium text-zinc-200">{inv.store}</td>
                <td className="px-5 py-3 text-zinc-400">{inv.plan}</td>
                <td className="px-5 py-3 text-right font-medium text-zinc-200">{formatCurrency(inv.amount)}</td>
                <td className="px-5 py-3">
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", STATUS_META[inv.status]?.color)}>
                    {inv.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-zinc-500">{inv.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
