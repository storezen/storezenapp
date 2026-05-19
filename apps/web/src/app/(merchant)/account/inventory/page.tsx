"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Package, AlertTriangle, CheckCircle, RefreshCw, Search,
  ChevronDown, ChevronUp, X, Plus, Minus, History, Loader2
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { formatCurrency, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/notifications/toast-system";

interface ProductStock {
  id: string;
  name: string;
  sku?: string;
  price: string;
  salePrice?: string | null;
  stock: number;
  lowStockThreshold: number;
  image?: string | null;
}

interface InventoryChange {
  id: string;
  productId: string;
  productName: string;
  change: number;
  reason: string;
  createdAt: string;
}

interface StockSummary {
  total: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
}

type TabId = "overview" | "low-stock" | "out-of-stock" | "history";

export default function InventoryPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [products, setProducts] = useState<ProductStock[]>([]);
  const [history, setHistory] = useState<InventoryChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editingStock, setEditingStock] = useState<{ id: string; stock: number } | null>(null);

  const summary: StockSummary = products.reduce(
    (acc, p) => {
      acc.total++;
      if (p.stock === 0) acc.outOfStock++;
      else if (p.stock <= p.lowStockThreshold) acc.lowStock++;
      else acc.inStock++;
      return acc;
    },
    { total: 0, inStock: 0, lowStock: 0, outOfStock: 0 }
  );

  const fetchProducts = useCallback(() => {
    setLoading(true);
    authFetch("/products?pageSize=1000")
      .then((data: unknown) => {
        const res = data as { products?: ProductStock[] };
        setProducts(res.products ?? []);
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const fetchHistory = useCallback(() => {
    authFetch("/inventory/products/00000000-0000-0000-0000-000000000000/inventory-history")
      .then((data: unknown) => {
        const res = data as { history?: InventoryChange[] };
        setHistory(res.history ?? []);
      })
      .catch(() => setHistory([]));
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchHistory();
  }, [fetchProducts, fetchHistory]);

  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);
  const outOfStockProducts = products.filter((p) => p.stock === 0);

  const filteredProducts = search
    ? products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    : products;

  async function updateStock(productId: string, newStock: number) {
    setUpdating(productId);
    try {
      await authFetch(`/products/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ stock: newStock }),
      });
      toast.success("Stock updated successfully");
      fetchProducts();
      setEditingStock(null);
    } catch {
      toast.error("Failed to update stock");
    } finally {
      setUpdating(null);
    }
  }

  const tabs: { id: TabId; label: string; count?: number; icon: React.ElementType }[] = [
    { id: "overview", label: "Overview", icon: Package },
    { id: "low-stock", label: "Low Stock", count: summary.lowStock, icon: AlertTriangle },
    { id: "out-of-stock", label: "Out of Stock", count: summary.outOfStock, icon: X },
    { id: "history", label: "History", icon: History },
  ];

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Inventory</h1>
        <p className="mt-1 text-sm text-zinc-500">Manage your product stock levels</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-zinc-200 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "border-zinc-900 text-zinc-900"
                  : "border-transparent text-zinc-500 hover:text-zinc-700"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={cn(
                  "rounded-full px-1.5 py-0.5 text-xs",
                  tab.id === "out-of-stock" ? "bg-red-100 text-red-700" :
                  tab.id === "low-stock" ? "bg-amber-100 text-amber-700" :
                  "bg-zinc-100 text-zinc-600"
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      {(activeTab === "overview" || activeTab === "low-stock" || activeTab === "out-of-stock") && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="pl-10"
          />
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : (
        <>
          {/* Overview */}
          {activeTab === "overview" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Products"
                value={summary.total}
                icon={Package}
                color="blue"
              />
              <StatCard
                label="In Stock"
                value={summary.inStock}
                icon={CheckCircle}
                color="emerald"
              />
              <StatCard
                label="Low Stock"
                value={summary.lowStock}
                icon={AlertTriangle}
                color="amber"
              />
              <StatCard
                label="Out of Stock"
                value={summary.outOfStock}
                icon={X}
                color="red"
              />
            </div>
          )}

          {/* Low Stock */}
          {activeTab === "low-stock" && (
            <div className="space-y-3">
              {filteredProducts.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length === 0 ? (
                <EmptyState
                  icon={CheckCircle}
                  title="No low stock products"
                  description="All your products have adequate stock levels"
                />
              ) : (
                filteredProducts
                  .filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold)
                  .map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      editingStock={editingStock}
                      setEditingStock={setEditingStock}
                      updateStock={updateStock}
                      updating={updating}
                    />
                  ))
              )}
            </div>
          )}

          {/* Out of Stock */}
          {activeTab === "out-of-stock" && (
            <div className="space-y-3">
              {filteredProducts.filter((p) => p.stock === 0).length === 0 ? (
                <EmptyState
                  icon={CheckCircle}
                  title="All products in stock"
                  description="No products are out of stock"
                />
              ) : (
                filteredProducts
                  .filter((p) => p.stock === 0)
                  .map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      editingStock={editingStock}
                      setEditingStock={setEditingStock}
                      updateStock={updateStock}
                      updating={updating}
                    />
                  ))
              )}
            </div>
          )}

          {/* History */}
          {activeTab === "history" && (
            <div className="rounded-xl border border-zinc-200 bg-white">
              {history.length === 0 ? (
                <div className="p-8 text-center">
                  <History className="mx-auto h-10 w-10 text-zinc-300" />
                  <p className="mt-2 text-sm text-zinc-500">No inventory history yet</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {history.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full",
                          item.change > 0 ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                        )}>
                          {item.change > 0 ? <Plus className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="font-medium text-zinc-900">{item.productName}</p>
                          <p className="text-sm text-zinc-500">{item.reason}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "font-semibold",
                          item.change > 0 ? "text-emerald-600" : "text-red-600"
                        )}>
                          {item.change > 0 ? "+" : ""}{item.change}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: {
  label: string;
  value: number;
  icon: React.ElementType;
  color: "blue" | "emerald" | "amber" | "red";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", colors[color])}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-zinc-900">{value}</p>
          <p className="text-sm text-zinc-500">{label}</p>
        </div>
      </div>
    </div>
  );
}

function ProductRow({ product, editingStock, setEditingStock, updateStock, updating }: {
  product: ProductStock;
  editingStock: { id: string; stock: number } | null;
  setEditingStock: (s: { id: string; stock: number } | null) => void;
  updateStock: (id: string, stock: number) => void;
  updating: string | null;
}) {
  const isEditing = editingStock?.id === product.id;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
        {product.image ? (
          <Image src={product.image} alt={product.name} fill className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Package className="h-6 w-6 text-zinc-300" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="truncate font-medium text-zinc-900">{product.name}</p>
        {product.sku && <p className="text-xs text-zinc-500">SKU: {product.sku}</p>}
        <p className="text-sm text-zinc-500">{formatCurrency(Number(product.salePrice ?? product.price))}</p>
      </div>
      <div className="shrink-0">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={editingStock.stock}
              onChange={(e) => setEditingStock({ id: product.id, stock: parseInt(e.target.value) || 0 })}
              className="w-20"
              min={0}
            />
            <Button
              size="sm"
              onClick={() => updateStock(product.id, editingStock.stock)}
              disabled={updating === product.id}
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingStock(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <button
            onClick={() => setEditingStock({ id: product.id, stock: product.stock })}
            className={cn(
              "flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              product.stock === 0
                ? "bg-red-50 text-red-600 hover:bg-red-100"
                : product.stock <= product.lowStockThreshold
                ? "bg-amber-50 text-amber-600 hover:bg-amber-100"
                : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
            )}
          >
            <span>{product.stock}</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
        <Icon className="h-7 w-7 text-zinc-400" />
      </div>
      <h3 className="font-semibold text-zinc-900">{title}</h3>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
    </div>
  );
}