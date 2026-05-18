"use client";

import { useState, useEffect } from "react";
import { Search, Users, Download } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { EmptyCustomers } from "@/components/empty-states";

interface Customer {
  displayName: string;
  customerPhone: string;
  lastCity: string;
  orderCount: number;
  lastOrderAt: string | null;
  totalSpent: number;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    authFetch("/customers")
      .then((r: unknown) => {
        const data = r as { customers?: Customer[] };
        setCustomers(data.customers ?? []);
      })
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.displayName?.toLowerCase().includes(q) ||
      c.customerPhone?.includes(q)
    );
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Customers</h1>
          <p className="text-sm text-zinc-500">{customers.length} total</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs"
          onClick={() => window.open("/api/customers/export", "_blank")}
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <Input
          className="h-10 rounded-xl pl-9"
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="h-16 bg-zinc-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        customers.length === 0 ? (
          <EmptyCustomers />
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="h-10 w-10 text-zinc-300 mb-3" />
            <p className="text-sm font-medium text-zinc-500">No customers found</p>
            <p className="text-xs text-zinc-400 mt-1">
              Try a different search
            </p>
          </div>
        )
      ) : (
        <div className="space-y-2">
          {filtered.map((c, i) => (
            <div
              key={c.customerPhone || i}
              className="flex items-center justify-between rounded-xl border border-zinc-100 bg-white p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-900 truncate">
                  {c.displayName || "Unknown"}
                </p>
                <p className="text-xs text-zinc-400">
                  {c.customerPhone}
                  {c.lastCity ? ` · ${c.lastCity}` : ""}
                </p>
              </div>
              <div className="text-right shrink-0 ml-4">
                <p className="text-sm font-semibold text-zinc-900">
                  {formatCurrency(c.totalSpent)}
                </p>
                <p className="text-xs text-zinc-400">
                  {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
