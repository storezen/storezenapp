"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus, Search, Package, Edit, Trash2, Eye, Tag, List, Grid, ArrowUpDown,
  ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/components/ui/notifications/toast-system";
import { useConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyProducts } from "@/components/empty-states";
import type { Product } from "@/types";

type ViewMode = "grid" | "list";
type StatusFilter = "all" | "active" | "draft";
type StockFilter = "all" | "low" | "out";

export default function ProductsPage() {
  const router = useRouter();
  const { deleteProduct } = useConfirmModal();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const PAGE_SIZE = 50;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchProducts = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    if (search) params.set("q", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (stockFilter !== "all") params.set("stock", stockFilter);
    if (categoryFilter) params.set("category", categoryFilter);

    authFetch(`/products?${params}`)
      .then((data: unknown) => {
        const response = data as { products?: Product[]; total?: number };
        const list = response.products ?? [];
        setProducts(list);
        setTotal(response.total ?? 0);
        if (page === 1) {
          const cats = new Set<string>();
          list.forEach((p) => { if (p.category) cats.add(p.category); });
          setCategories(Array.from(cats).sort());
        }
      })
      .catch(() => toastRef.current.error("Failed to load products"))
      .finally(() => setLoading(false));
  }, [page, search, statusFilter, stockFilter, categoryFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, stockFilter, categoryFilter]);

  function filtered() {
    return products;
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered().length) setSelected(new Set());
    else setSelected(new Set(filtered().map((p) => p.id)));
  }

  async function bulkActivate() {
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selected).map((id) =>
          authFetch(`/products/${id}`, { method: "PATCH", body: JSON.stringify({ isActive: true, isDraft: false }) })
        )
      );
      setProducts((prev) => prev.map((p) => selected.has(p.id) ? { ...p, is_active: true, is_draft: false } : p));
      toastRef.current.success(`${selected.size} products activated`);
    } catch { toastRef.current.error("Bulk activation failed"); }
    finally { setBulkLoading(false); }
  }

  async function bulkDeactivate() {
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selected).map((id) =>
          authFetch(`/products/${id}`, { method: "PATCH", body: JSON.stringify({ isActive: false, isDraft: true }) })
        )
      );
      setProducts((prev) => prev.map((p) => selected.has(p.id) ? { ...p, is_active: false, is_draft: true } : p));
      toastRef.current.success(`${selected.size} products deactivated`);
    } catch { toastRef.current.error("Bulk deactivation failed"); }
    finally { setBulkLoading(false); }
  }

  async function bulkDelete() {
    if (!window.confirm(`Delete ${selected.size} products? This cannot be undone.`)) return;
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selected).map((id) => authFetch(`/products/${id}`, { method: "DELETE" }))
      );
      setProducts((prev) => prev.filter((p) => !selected.has(p.id)));
      toastRef.current.success(`${selected.size} products deleted`);
    } catch { toastRef.current.error("Bulk delete failed"); }
    finally { setBulkLoading(false); }
  }

  function handleDelete(productId: string) {
    deleteProduct(() => {
      authFetch(`/products/${productId}`, { method: "DELETE" })
        .then(() => {
          setProducts((prev) => prev.filter((p) => p.id !== productId));
          toast.success("Product deleted");
        })
        .catch(() => toast.error("Failed to delete product"));
    });
  }

  const filteredProducts = filtered();
  const hasFilters = search || statusFilter !== "all" || stockFilter !== "all" || categoryFilter;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="h-10 bg-zinc-100 rounded-lg animate-pulse" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-zinc-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Products</h1>
          <p className="text-xs text-zinc-500">
            {total} product{total !== 1 ? "s" : ""}
            {filteredProducts.length < total && ` (page ${page} of ${totalPages})`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => router.push("/account/products/categories")}>
            <Tag className="h-4 w-4 mr-1" />
            Categories
          </Button>
          <Button size="sm" onClick={() => router.push("/account/products/new")}>
            <Plus className="h-4 w-4 mr-1" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-600"
        >
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as StockFilter)}
          className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-600"
        >
          <option value="all">All stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
        {categories.length > 0 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-600"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
        <div className="flex items-center gap-1 ml-auto">
          <button
            onClick={() => setViewMode("list")}
            className={cn("p-1.5 rounded-lg", viewMode === "list" ? "bg-zinc-100 text-zinc-900" : "text-zinc-400 hover:text-zinc-600")}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={cn("p-1.5 rounded-lg", viewMode === "grid" ? "bg-zinc-100 text-zinc-900" : "text-zinc-400 hover:text-zinc-600")}
          >
            <Grid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bulk actions bar */}
      {selected.size > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900 text-white rounded-lg text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={bulkActivate} disabled={bulkLoading}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 rounded-md text-xs font-medium disabled:opacity-50">
              {bulkLoading ? "..." : "Activate"}
            </button>
            <button onClick={bulkDeactivate} disabled={bulkLoading}
              className="px-3 py-1 bg-zinc-600 hover:bg-zinc-500 rounded-md text-xs font-medium disabled:opacity-50">
              Draft
            </button>
            <button onClick={bulkDelete} disabled={bulkLoading}
              className="px-3 py-1 bg-red-600 hover:bg-red-500 rounded-md text-xs font-medium disabled:opacity-50">
              Delete
            </button>
            <button onClick={() => setSelected(new Set())} className="text-zinc-400 hover:text-white text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {filteredProducts.length === 0 && (
        <div className="text-center">
          {products.length === 0 ? (
            <EmptyProducts />
          ) : (
            <>
              <Search className="mx-auto h-10 w-10 text-zinc-200" />
              <h3 className="mt-3 font-medium text-zinc-900">No matching products</h3>
              <p className="text-sm text-zinc-500 mt-1">Try different filters or search terms</p>
              <button onClick={() => { setSearch(""); setStatusFilter("all"); setStockFilter("all"); setCategoryFilter(""); }}
                className="mt-3 text-sm text-emerald-600 hover:text-emerald-700 font-medium">
                Clear all filters
              </button>
            </>
          )}
        </div>
      )}

      {/* Grid view */}
      {filteredProducts.length > 0 && viewMode === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredProducts.map((product) => (
            <div key={product.id} className="group relative bg-white rounded-xl border border-zinc-200 overflow-hidden hover:shadow-sm transition-shadow">
              <div className="aspect-square bg-zinc-50">
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="h-8 w-8 text-zinc-200" />
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="text-sm font-medium text-zinc-900 truncate">{product.name}</p>
                <p className="text-sm font-bold text-emerald-600 mt-0.5">
                  {formatCurrency(product.sale_price ?? product.price)}
                </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <StatusBadge active={product.is_active !== false} />
                    <span className={cn("text-[10px]",
                      (product.stock ?? 0) === 0 ? "text-red-400" :
                      (product.stock ?? 0) <= (product.low_stock_threshold ?? 5) ? "text-amber-500" :
                      "text-zinc-400"
                    )}>
                      {(product.stock ?? 0) === 0 ? "Out of stock" : `${product.stock ?? 0} in stock`}
                    </span>
                  </div>
              </div>
              <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => router.push(`/account/products/${product.id}`)}
                  className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm hover:bg-white">
                  <Edit className="h-3.5 w-3.5 text-zinc-600" />
                </button>
                <button onClick={() => handleDelete(product.id)}
                  className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm hover:bg-white">
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List view */}
      {filteredProducts.length > 0 && viewMode === "list" && (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.size === filteredProducts.length && filteredProducts.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-zinc-300"
                  />
                </th>
                <th className="text-left px-3 py-3 text-[10px] font-semibold uppercase text-zinc-400">Product</th>
                <th className="text-left px-3 py-3 text-[10px] font-semibold uppercase text-zinc-400 hidden sm:table-cell">Price</th>
                <th className="text-left px-3 py-3 text-[10px] font-semibold uppercase text-zinc-400 hidden md:table-cell">Stock</th>
                <th className="text-left px-3 py-3 text-[10px] font-semibold uppercase text-zinc-400 hidden md:table-cell">Status</th>
                <th className="text-right px-3 py-3 text-[10px] font-semibold uppercase text-zinc-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(product.id)}
                      onChange={() => toggleSelect(product.id)}
                      className="rounded border-zinc-300"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <Link href={`/account/products/${product.id}`} className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-zinc-50 rounded-lg overflow-hidden shrink-0">
                        {product.images?.[0] ? (
                          <img src={product.images[0]} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-4 w-4 text-zinc-200" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 truncate">{product.name}</p>
                        {product.category && (
                          <p className="text-[11px] text-zinc-400 truncate">{product.category}</p>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="px-3 py-3 hidden sm:table-cell">
                    <span className="text-sm font-medium text-zinc-900">{formatCurrency(product.sale_price ?? product.price)}</span>
                    {product.sale_price && (
                      <span className="ml-1.5 text-[11px] text-zinc-400 line-through">{formatCurrency(product.price)}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 hidden md:table-cell">
                    <span className={cn("text-sm",
                      (product.stock ?? 0) === 0 ? "text-red-500 font-medium" :
                      (product.stock ?? 0) <= (product.low_stock_threshold ?? 5) ? "text-amber-600 font-medium" :
                      "text-zinc-600"
                    )}>
                      {product.stock ?? 0}
                    </span>
                  </td>
                  <td className="px-3 py-3 hidden md:table-cell">
                    <StatusBadge active={product.is_active !== false} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex items-center justify-end gap-0.5">
                      <Link href={`/products/${product.slug || product.id}`} target="_blank"
                        className="p-1.5 hover:bg-zinc-100 rounded-lg">
                        <Eye className="h-3.5 w-3.5 text-zinc-400" />
                      </Link>
                      <Link href={`/account/products/${product.id}`}
                        className="p-1.5 hover:bg-zinc-100 rounded-lg">
                        <Edit className="h-3.5 w-3.5 text-zinc-400" />
                      </Link>
                      <button onClick={() => handleDelete(product.id)}
                        className="p-1.5 hover:bg-red-50 rounded-lg">
                        <Trash2 className="h-3.5 w-3.5 text-zinc-400 hover:text-red-500" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-zinc-500">
            Page {page} of {totalPages} ({total} total)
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
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => {
              if (pg < page - 2 || pg > page + 2) return null;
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
      )}
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium",
      active
        ? "bg-emerald-50 text-emerald-700"
        : "bg-zinc-100 text-zinc-500"
    )}>
      <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-emerald-500" : "bg-zinc-300")} />
      {active ? "Active" : "Draft"}
    </span>
  );
}
