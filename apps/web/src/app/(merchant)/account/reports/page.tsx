"use client";

import { useState, useEffect } from "react";
import { BarChart3, Download, TrendingUp, Package, DollarSign, ShoppingCart } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

export default function ReportsPage() {
  const [days, setDays] = useState(30);
  const [salesData, setSalesData] = useState<any>(null);
  const [productData, setProductData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"sales" | "products">("sales");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      authFetch(`/reports/sales?days=${days}`),
      authFetch("/reports/products"),
    ]).then(([s, p]) => {
      setSalesData(s);
      setProductData(p);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [days]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-32 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-3 gap-3">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-zinc-200 rounded-xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  const salesRows = salesData?.rows ?? [];
  const totals = salesData?.totals ?? {};
  const products = productData?.products ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Reports</h1>
          <p className="text-sm text-zinc-500">Last {days} days</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs"
            onClick={() => window.open(`/api/reports/sales/csv?days=${days}`, "_blank")}
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="rounded-xl border border-zinc-100 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
            <ShoppingCart className="h-3.5 w-3.5" />
            Orders
          </div>
          <p className="text-xl font-bold text-zinc-900">{totals.orders ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-100 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
            <DollarSign className="h-3.5 w-3.5" />
            Revenue
          </div>
          <p className="text-xl font-bold text-zinc-900">{formatCurrency(totals.revenue ?? 0)}</p>
        </div>
        <div className="rounded-xl border border-zinc-100 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
            <Package className="h-3.5 w-3.5" />
            Items Sold
          </div>
          <p className="text-xl font-bold text-zinc-900">{totals.items ?? 0}</p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 mb-4 p-1 bg-zinc-100 rounded-xl">
        <button onClick={() => setTab("sales")}
          className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium ${tab === "sales" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500"}`}
        >Sales</button>
        <button onClick={() => setTab("products")}
          className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium ${tab === "products" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500"}`}
        >Products</button>
      </div>

      {tab === "sales" ? (
        salesRows.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <BarChart3 className="h-10 w-10 text-zinc-300 mb-3" />
            <p className="text-sm text-zinc-500">No sales data yet</p>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-100 bg-white">
            <div className="divide-y divide-zinc-100">
              {salesRows.slice(-30).reverse().map((row: any) => (
                <div key={row.day} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                  <span className="w-24 text-zinc-500 shrink-0">
                    {new Date(row.day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                  <div className="flex-1 h-4 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, (row.revenue / Math.max(...salesRows.map((r: any) => Number(r.revenue)), 1)) * 100)}%` }}
                    />
                  </div>
                  <span className="w-20 text-right text-zinc-700 font-medium">{formatCurrency(Number(row.revenue))}</span>
                  <span className="w-10 text-right text-zinc-400">{row.orders}</span>
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        products.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Package className="h-10 w-10 text-zinc-300 mb-3" />
            <p className="text-sm text-zinc-500">No products yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {products.slice(0, 20).map((p: any) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-white p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900 truncate">{p.name}</p>
                  <p className="text-xs text-zinc-400">{p.salesCount} sold · Stock: {p.stock}</p>
                </div>
                <p className="text-sm font-semibold text-zinc-900 shrink-0 ml-4">{formatCurrency(Number(p.revenue))}</p>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
