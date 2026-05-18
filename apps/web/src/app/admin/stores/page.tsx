"use client";

import { useEffect, useState } from "react";
import { Store, Search, CheckCircle, XCircle, Eye, Loader2, RefreshCw } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/components/ui/notifications/toast-system";

type AdminStore = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPlan?: string;
};

export default function StoresPage() {
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  const loadStores = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filter !== "all") params.set("status", filter);
    if (search) params.set("search", search);

    authFetch(`/admin/stores?${params}`)
      .then((r) => {
        const data = r as { stores?: AdminStore[] };
        setStores(data.stores ?? []);
      })
      .catch(() => {
        toast.error("Failed to load stores");
        setStores([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStores();
  }, [filter, search]);

  const filteredStores = stores.filter(s => {
    const matchesSearch = !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.ownerName?.toLowerCase().includes(search.toLowerCase()) ||
      s.ownerEmail?.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const statusCounts = stores.reduce((acc, s) => {
    acc[s.isActive ? "active" : "inactive"] = (acc[s.isActive ? "active" : "inactive"] || 0) + 1;
    return acc;
  }, { active: 0, inactive: 0 } as Record<string, number>);

  async function handleToggle(id: string) {
    try {
      const updated = await authFetch(`/admin/stores/${id}/toggle`, { method: "PUT" }) as AdminStore;
      setStores(stores.map(s => s.id === id ? { ...s, isActive: updated.isActive } : s));
      toast.success("Store status updated");
    } catch {
      toast.error("Failed to update store status");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Stores</h1>
        <p className="mt-1 text-sm text-zinc-500">Manage and approve stores on the platform</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <button
          onClick={() => setFilter("all")}
          className={cn("rounded-xl border p-4 text-left transition-all", filter === "all" ? "border-zinc-600 bg-zinc-800 text-zinc-100" : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700")}
        >
          <p className="text-2xl font-bold">{stores.length}</p>
          <p className={cn("text-sm", filter === "all" ? "text-zinc-400" : "text-zinc-500")}>Total</p>
        </button>
        <button
          onClick={() => setFilter("active")}
          className={cn("rounded-xl border p-4 text-left transition-all", filter === "active" ? "border-emerald-600 bg-emerald-600 text-white" : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700")}
        >
          <p className="text-2xl font-bold">{statusCounts.active || 0}</p>
          <p className={cn("text-sm", filter === "active" ? "text-emerald-100" : "text-zinc-500")}>Active</p>
        </button>
        <button
          onClick={() => setFilter("inactive")}
          className={cn("rounded-xl border p-4 text-left transition-all", filter === "inactive" ? "border-red-600 bg-red-600 text-white" : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700")}
        >
          <p className="text-2xl font-bold">{statusCounts.inactive || 0}</p>
          <p className={cn("text-sm", filter === "inactive" ? "text-red-100" : "text-zinc-500")}>Inactive</p>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          placeholder="Search stores..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLoading(true);
          }}
          className="pl-10 bg-zinc-800 border-zinc-700 text-zinc-300 placeholder-zinc-500"
        />
      </div>

      {/* Loading or Empty State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
        </div>
      ) : filteredStores.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 py-16 text-center">
          <Store className="h-12 w-12 text-zinc-600" strokeWidth={1.25} />
          <p className="mt-4 text-base font-semibold text-zinc-300">No stores found</p>
          <p className="mt-1 text-sm text-zinc-500">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-800/30">
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">Store</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">Owner</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">Slug</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">Plan</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">Created</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filteredStores.map((store) => (
                <tr key={store.id} className="hover:bg-zinc-800/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <Store className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium text-zinc-200">{store.name}</p>
                        <p className="text-xs text-zinc-500">storezen.pk/{store.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-zinc-200">{store.ownerName || "—"}</p>
                    <p className="text-xs text-zinc-500">{store.ownerEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-zinc-400">/{store.slug}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize",
                      store.ownerPlan === "growth" && "bg-violet-500/10 text-violet-400 border border-violet-500/20",
                      store.ownerPlan === "starter" && "bg-blue-500/10 text-blue-400 border border-blue-500/20",
                      (!store.ownerPlan || store.ownerPlan === "free") && "bg-zinc-800 text-zinc-400 border border-zinc-700",
                    )}>
                      {store.ownerPlan || "free"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium",
                      store.isActive ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400",
                    )}>
                      {store.isActive ? <CheckCircle className="h-3 w-3 mr-1" /> : <XCircle className="h-3 w-3 mr-1" />}
                      {store.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-zinc-500">
                      {store.createdAt ? new Date(store.createdAt).toLocaleDateString("en-PK", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant={store.isActive ? "outline" : "primary"}
                        onClick={() => handleToggle(store.id)}
                        className={store.isActive ? "border-zinc-700 text-zinc-400 hover:bg-zinc-800" : ""}
                      >
                        {store.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
