"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, Search, Filter, Download, MoreVertical, Eye, ChevronDown, ArrowUpDown, MessageCircle, Copy, X, Check, Loader2, RefreshCw } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { WHATSAPP } from "@/lib/constants";
import { getStatusConfig } from "@/lib/order-status";
import { cn, formatCurrency } from "@/lib/utils";
import { useAdminUI } from "@/contexts/AdminUIContext";
import { useToast } from "@/components/ui/notifications/toast-system";
import { SkeletonTable } from "@/components/ui/notifications/loading-states";

type Order = {
  id: string;
  customer_name?: string;
  customer_phone?: string;
  customer_city?: string;
  total: number;
  order_status?: string;
  payment_method?: string;
  payment_status?: string;
  createdAt: string;
  itemCount?: number;
};

type Status = "all" | "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
type SortKey = "createdAt" | "total" | "customer_name";
type SortDir = "asc" | "desc";

export default function AdminOrdersPage() {
  const { pushToast } = useAdminUI();
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const data = await authFetch("/admin/orders?limit=500") as { orders?: Order[] };
      setOrders((data.orders ?? []) as Order[]);
      if (isRefresh) toast.success("Orders refreshed");
    } catch {
      setOrders([]);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  const filtered = orders
    .filter((o) => {
      if (status !== "all") {
        const orderStatus = o.order_status ?? "";
        if (status === "pending") {
          if (!["pending", "pending_confirmation", "new"].includes(orderStatus)) return false;
        } else if (orderStatus !== status) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        if (
          !o.id.toLowerCase().includes(q) &&
          !(o.customer_name ?? "").toLowerCase().includes(q) &&
          !(o.customer_phone ?? "").includes(q)
        )
          return false;
      }
      return true;
    })
    .sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "createdAt": cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
        case "total": cmp = (a.total ?? 0) - (b.total ?? 0); break;
        case "customer_name": cmp = (a.customer_name ?? "").localeCompare(b.customer_name ?? ""); break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  }

  function toggleAll() {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((o) => o.id)));
  }

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  const handleBulkStatus = async (newStatus: string) => {
    if (selected.size === 0) return;
    setBulkUpdating(true);
    try {
      const ids = Array.from(selected);
      await authFetch("/orders/bulk-status", {
        method: "POST",
        body: JSON.stringify({ ids, status: newStatus }),
      });
      pushToast(`Updated ${ids.length} orders to ${newStatus}`);
      setSelected(new Set());
      void load();
    } catch {
      pushToast("Failed to update orders");
    } finally {
      setBulkUpdating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100">Orders</h1>
          <p className="mt-0.5 text-sm text-zinc-500">{orders.length} total orders</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="md" className="h-11 gap-2 rounded-xl font-semibold border-zinc-700 text-zinc-300">
            <Download className="h-4 w-4" strokeWidth={2} />
            Export
          </Button>
          <button onClick={() => load(true)} disabled={refreshing} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
            <RefreshCw className={cn("h-5 w-5 text-zinc-400", refreshing && "animate-spin")} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {[
          { key: "all", label: "All", count: orders.length, color: "bg-zinc-800/50 text-zinc-400 border-zinc-700" },
          { key: "pending", label: "Pending", count: orders.filter((o) => ["pending", "pending_confirmation", "new"].includes(o.order_status ?? "")).length, color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
          { key: "confirmed", label: "Confirmed", count: orders.filter((o) => o.order_status === "confirmed").length, color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
          { key: "processing", label: "Processing", count: orders.filter((o) => o.order_status === "processing").length, color: "bg-violet-500/10 text-violet-400 border-violet-500/20" },
          { key: "shipped", label: "Shipped", count: orders.filter((o) => o.order_status === "shipped").length, color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" },
          { key: "delivered", label: "Delivered", count: orders.filter((o) => o.order_status === "delivered").length, color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
        ].map(({ key, label, count, color }) => (
          <button
            key={key} type="button"
            onClick={() => setStatus(key as Status)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-2xl border p-3 transition-all",
              status === key ? "border-zinc-700 bg-zinc-800/50" : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700",
            )}
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</span>
            <span className={cn("text-lg font-extrabold", status === key ? "text-zinc-100" : "text-zinc-300")}>{count}</span>
          </button>
        ))}
      </div>

      {selected.size > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium tabular-nums text-zinc-200">{selected.size} selected</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" className="h-8 border-zinc-600 bg-zinc-700 text-zinc-200 hover:bg-zinc-600" onClick={() => handleBulkStatus("confirmed")} disabled={bulkUpdating}>
              {bulkUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="mr-1 h-3 w-3" />}Confirm
            </Button>
            <Button size="sm" variant="secondary" className="h-8 border-zinc-600 bg-zinc-700 text-zinc-200 hover:bg-zinc-600" onClick={() => handleBulkStatus("shipped")} disabled={bulkUpdating}>
              {bulkUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="mr-1 h-3 w-3" />}Ship
            </Button>
            <Button size="sm" variant="secondary" className="h-8 border-zinc-600 bg-zinc-700 text-zinc-200 hover:bg-zinc-600" onClick={() => handleBulkStatus("delivered")} disabled={bulkUpdating}>
              {bulkUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="mr-1 h-3 w-3" />}Delivered
            </Button>
            <Button size="sm" variant="secondary" className="h-8 border-zinc-600 bg-zinc-700 text-zinc-200 hover:bg-zinc-600" onClick={() => setSelected(new Set())}>Clear</Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" strokeWidth={2} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by order ID, name, phone…" className="h-10 pl-9 bg-zinc-800 border-zinc-700 text-zinc-300 placeholder-zinc-500" />
          {search && (
            <button type="button" onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          )}
        </div>
        <Button variant="secondary" size="md" className="h-10 gap-2 rounded-xl text-xs font-semibold border-zinc-700 text-zinc-300" onClick={() => setFilterOpen(!filterOpen)}>
          <Filter className="h-4 w-4" strokeWidth={2} />Filters
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", filterOpen && "rotate-180")} strokeWidth={2} />
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-800/40">
                <th className="w-10 px-4 py-3 text-left">
                  <input type="checkbox" className="h-4 w-4 accent-zinc-500" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} />
                </th>
                <th className="px-4 py-3 text-left">
                  <button type="button" onClick={() => toggleSort("customer_name")} className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-300">
                    Customer <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Payment</th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => toggleSort("total")} className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-300">
                    Total <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button type="button" onClick={() => toggleSort("createdAt")} className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-300">
                    Date <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonTable rows={8} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <ShoppingCart className="mx-auto h-10 w-10 text-zinc-600" strokeWidth={1.5} />
                    <p className="mt-3 text-sm font-medium text-zinc-500">No orders found</p>
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const meta = getStatusConfig(order.order_status ?? "pending");
                  const Icon = meta.icon;
                  return (
                    <tr key={order.id} className={cn("group border-b border-zinc-800/50 transition-colors hover:bg-zinc-800/30", selected.has(order.id) && "bg-zinc-800/30")}>
                      <td className="px-4 py-3">
                        <input type="checkbox" className="h-4 w-4 accent-zinc-500" checked={selected.has(order.id)} onChange={() => toggle(order.id)} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          <p className="font-mono text-[12px] text-zinc-500">#{order.id?.slice(0, 12)}</p>
                          <p className="font-medium text-zinc-200">{order.customer_name || "—"}</p>
                          <p className="text-xs text-zinc-500">{order.customer_phone}{order.customer_city ? ` · ${order.customer_city}` : ""}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide", meta.bg, meta.color)}>
                          <Icon className="h-3 w-3" strokeWidth={2} />{meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={order.payment_status === "paid" ? "success" : "warning"} className="text-[10px]">
                          {order.payment_status === "paid" ? "Paid" : "COD"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="tabular-nums font-bold text-zinc-200">{formatCurrency(order.total)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-zinc-500">{new Date(order.createdAt).toLocaleDateString("en-PK", { month: "short", day: "numeric" })}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="relative">
                          <button type="button" onClick={() => setOpenMenu(openMenu === order.id ? null : order.id)} className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300">
                            <MoreVertical className="h-4 w-4" strokeWidth={2} />
                          </button>
                          <AnimatePresence>
                            {openMenu === order.id && (
                              <motion.div initial={{ opacity: 0, y: 5, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 5, scale: 0.95 }} transition={{ duration: 0.15 }} className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-800 shadow-xl">
                                <Link href={`/admin/orders/${order.id}`} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-700">
                                  <Eye className="h-4 w-4 text-zinc-500" strokeWidth={2} /> View Details
                                </Link>
                                <button className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-700">
                                  <Copy className="h-4 w-4 text-zinc-500" strokeWidth={2} /> Copy Order ID
                                </button>
                                {WHATSAPP && order.customer_phone && (
                                  <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi ${order.customer_name}, your order #${order.id} is being processed`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-emerald-400 transition-colors hover:bg-emerald-500/10">
                                    <MessageCircle className="h-4 w-4" strokeWidth={2} /> Send WhatsApp
                                  </a>
                                )}
                                <div className="border-t border-zinc-700" />
                                <button className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-red-400 transition-colors hover:bg-red-500/10">
                                  <X className="h-4 w-4" strokeWidth={2} /> Cancel Order
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-zinc-800 px-4 py-3">
          <p className="text-xs text-zinc-500">{selected.size > 0 ? `${selected.size} selected` : `${filtered.length} orders`}</p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 rounded-lg px-2 text-xs font-medium text-zinc-400 hover:text-zinc-200">Previous</Button>
            <Button variant="ghost" size="sm" className="h-8 rounded-lg px-2 text-xs font-medium text-zinc-400 hover:text-zinc-200">Next</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
