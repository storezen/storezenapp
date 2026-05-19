"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Search,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, cn } from "@/lib/utils";
import { SkeletonTable } from "@/components/ui/notifications/loading-states";
import { useToast } from "@/components/ui/notifications/toast-system";
import { EmptyOrders } from "@/components/empty-states";
import type { Order } from "@/types";

type StatusFilter = "all" | "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  new: { label: "New", color: "text-amber-700", bg: "bg-amber-50" },
  pending: { label: "Pending", color: "text-amber-700", bg: "bg-amber-50" },
  pending_confirmation: { label: "Pending", color: "text-amber-700", bg: "bg-amber-50" },
  confirmed: { label: "Confirmed", color: "text-emerald-700", bg: "bg-emerald-50" },
  processing: { label: "Processing", color: "text-emerald-700", bg: "bg-emerald-50" },
  packed: { label: "Packed", color: "text-emerald-700", bg: "bg-emerald-50" },
  shipped: { label: "Shipped", color: "text-violet-700", bg: "bg-violet-50" },
  in_transit: { label: "In Transit", color: "text-violet-700", bg: "bg-violet-50" },
  out_for_delivery: { label: "Out for Delivery", color: "text-violet-700", bg: "bg-violet-50" },
  delivered: { label: "Delivered", color: "text-emerald-700", bg: "bg-emerald-50" },
  cancelled: { label: "Cancelled", color: "text-red-700", bg: "bg-red-50" },
};

const statusMap: Record<StatusFilter, string[]> = {
  all: [],
  pending: ["new", "pending", "pending_confirmation"],
  confirmed: ["confirmed", "processing", "packed"],
  shipped: ["shipped", "in_transit", "out_for_delivery"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

const PAGE_SIZE = 25;

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));

  const fetchOrders = useCallback(() => {
    setRefreshing(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    if (filter !== "all") params.set("status", filter);
    if (search) params.set("search", search);

    authFetch(`/orders?${params}`)
      .then((r: unknown) => {
        const data = r as { orders?: Order[]; stats?: { totalOrders?: number } };
        setOrders(data.orders ?? []);
        setTotalOrders(data.stats?.totalOrders ?? 0);
      })
      .catch(() => {
        toastRef.current.error("Failed to load orders");
        setOrders([]);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, [page, filter, search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  useEffect(() => {
    setPage(1);
  }, [filter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Orders</h1>
          <p className="text-sm text-zinc-500">{totalOrders} total</p>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchOrders} disabled={refreshing} className="self-start sm:self-center">
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
        </Button>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2 -mx-4 px-4">
        {(["all", "pending", "confirmed", "shipped", "delivered", "cancelled"] as StatusFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all",
              filter === f
                ? "bg-zinc-900 text-white"
                : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            )}
          >
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
        <Input
          placeholder="Search orders by ID, name, or phone..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setSearch(searchInput);
          }}
          onBlur={() => setSearch(searchInput)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : orders.length === 0 ? (
        totalOrders === 0 ? (
          <EmptyOrders />
        ) : (
          <div className="text-center py-16 bg-white rounded-xl border border-zinc-200">
            <ShoppingCart className="mx-auto h-10 w-10 text-zinc-300" />
            <h3 className="mt-4 font-bold text-zinc-900">No orders found</h3>
            <p className="text-sm text-zinc-500 mt-1">Try different filters or search terms</p>
          </div>
        )
      ) : (
        <>
          <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-100">
                  <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide">Order</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide">Customer</th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-zinc-500 uppercase tracking-wide">Total</th>
                  <th className="px-6 py-3 text-center text-xs font-bold text-zinc-500 uppercase tracking-wide">Status</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((order) => {
                  const meta = statusConfig[order.order_status ?? "pending"] || statusConfig.pending;
                  return (
                    <tr key={order.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <Link href={`/account/orders/${order.id}`} className="font-bold text-zinc-900 hover:text-primary">
                          #{order.id?.slice(-6)}
                        </Link>
                        <p className="text-xs text-zinc-400 mt-0.5">{order.items?.length || 0} items</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-zinc-600">
                          {new Date(order.created_at).toLocaleDateString("en-PK", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-zinc-900">{order.customer_name || "—"}</p>
                        <p className="text-xs text-zinc-500">{order.customer_city}</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-zinc-900">{formatCurrency(order.total)}</span>
                        <p className="text-xs text-zinc-500 mt-0.5">{order.payment_method === "cod" ? "COD" : "Paid"}</p>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={cn("inline-flex px-2.5 py-1 rounded-full text-xs font-bold", meta.bg, meta.color)}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/account/orders/${order.id}`}
                          className="p-2 hover:bg-zinc-100 rounded-lg inline-block"
                        >
                          <ChevronRight className="h-4 w-4 text-zinc-400" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-500">
              Showing {(page - 1) * PAGE_SIZE + 1}&ndash;{Math.min(page * PAGE_SIZE, totalOrders)} of {totalOrders}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                const pg = start + i;
                if (pg > totalPages) return null;
                return (
                  <button
                    key={pg}
                    onClick={() => setPage(pg)}
                    className={cn(
                      "w-8 h-8 rounded-lg text-sm font-medium transition-all",
                      pg === page ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-100"
                    )}
                  >
                    {pg}
                  </button>
                );
              })}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages}
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
