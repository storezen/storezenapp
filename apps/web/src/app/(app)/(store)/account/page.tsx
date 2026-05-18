"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Package,
  ShoppingCart,
  Plus,
  ArrowRight,
  Users,
  TrendingUp,
  ExternalLink,
  CheckCircle2,
  Circle,
  Layout,
  Settings,
  DollarSign,
  ChevronRight,
  Store,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, cn } from "@/lib/utils";
import type { Order, Product } from "@/types";

interface ChecklistItem {
  key: string;
  label: string;
  href: string;
}

const CHECKLIST: ChecklistItem[] = [
  { key: "product", label: "Add your first product", href: "/account/products/new" },
  { key: "homepage", label: "Customize your homepage", href: "/account/homepage" },
  { key: "delivery", label: "Set up delivery options", href: "/account/settings" },
  { key: "share", label: "Share your store", href: "#" },
];

export default function AccountPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [storeData, setStoreData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [checklist, setChecklist] = useState<string[]>([]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "n") {
        e.preventDefault();
        router.push("/account/products/new");
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [router]);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!authLoading && user && localStorage.getItem("onboarding_completed") !== "true") {
      const redirected = sessionStorage.getItem("onboarding_redirected");
      if (!redirected) {
        sessionStorage.setItem("onboarding_redirected", "true");
        router.push("/setup/business");
      }
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user?.storeId) return;
    Promise.all([
      authFetch("/orders").catch(() => ({ orders: [] })),
      authFetch("/products?stats=true").catch(() => ({ products: [] })),
      authFetch("/stores/my").catch(() => null),
    ]).then(([o, p, s]) => {
      setOrders((o as { orders?: Order[] }).orders ?? []);
      setProducts((p as { products?: Product[] }).products ?? []);
      if (s) setStoreData(s as Record<string, unknown>);
    }).finally(() => setLoading(false));
  }, [user?.storeId]);

  useEffect(() => {
    const saved = localStorage.getItem("checklist_done");
    if (saved) {
      setChecklist(JSON.parse(saved));
    } else {
      setChecklist([]);
    }
  }, []);

  const toggleChecklist = useCallback((key: string) => {
    setChecklist((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      localStorage.setItem("checklist_done", JSON.stringify(next));
      return next;
    });
  }, []);

  const todayRevenue = orders.filter((o) => {
    const d = new Date(o.created_at);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  }).reduce((s, o) => s + Number(o.total), 0);

  const weekRevenue = orders.filter((o) => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return new Date(o.created_at).getTime() >= weekAgo;
  }).reduce((s, o) => s + Number(o.total), 0);

  const pendingOrders = orders.filter((o) =>
    ["pending", "new", "pending_confirmation"].includes(o.order_status ?? "")
  ).length;

  const totalCustomers = new Set(orders.map((o) => o.customer_phone)).size;

  const lowStockProducts = products.filter((p) => (p.stock ?? 0) <= 5).length;

  const weekOrdersCount = orders.filter((o) => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return new Date(o.created_at).getTime() >= weekAgo;
  }).length;

  const lastWeekRevenue = orders.filter((o) => {
    const now = Date.now();
    const twoWeeksAgo = now - 14 * 24 * 60 * 60 * 1000;
    const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const d = new Date(o.created_at).getTime();
    return d >= twoWeeksAgo && d < oneWeekAgo;
  }).reduce((s, o) => s + Number(o.total), 0);

  const revenueTrend = lastWeekRevenue > 0
    ? Math.round(((weekRevenue - lastWeekRevenue) / lastWeekRevenue) * 100)
    : weekRevenue > 0 ? 100 : 0;

  if (authLoading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-48 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-zinc-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) return null;

  const hasProducts = products.length > 0;
  const hasOrders = orders.length > 0;
  const checklistProgress = CHECKLIST.length > 0
    ? Math.round((checklist.length / CHECKLIST.length) * 100)
    : 100;

  const themeColors = storeData?.themeColors as Record<string, unknown> | null;
  const hasTheme = !!themeColors && (!!themeColors.primary || !!themeColors.accent);
  const hasContact = !!storeData?.whatsappNumber;
  const hasLogo = !!storeData?.logo;

  const healthItems = [
    { key: "products", label: "Has products", done: hasProducts, points: 20 },
    { key: "orders", label: "Has orders", done: hasOrders, points: 20 },
    { key: "theme", label: "Theme customized", done: hasTheme, points: 20 },
    { key: "contact", label: "Contact info added", done: hasContact, points: 20 },
    { key: "logo", label: "Logo uploaded", done: hasLogo, points: 20 },
  ];

  const healthScore = healthItems.reduce((s, i) => s + (i.done ? i.points : 0), 0);
  const missingItems = healthItems.filter((i) => !i.done);
  const healthColor = healthScore >= 80 ? "text-emerald-600" : healthScore >= 40 ? "text-amber-600" : "text-red-500";
  const healthBarColor = healthScore >= 80 ? "bg-emerald-500" : healthScore >= 40 ? "bg-amber-500" : "bg-red-400";

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">
            {hasOrders || hasProducts ? "Dashboard" : "Welcome to your store"}
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {hasOrders || hasProducts
              ? `Good ${new Date().getHours() < 12 ? "morning" : "afternoon"}, ${user.name || "there"}`
              : "Let&apos;s get you set up in minutes"}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => router.push("/account/products/new")}
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Add Product
          <kbd className="hidden sm:inline-flex ml-1 items-center px-1.5 py-0.5 text-[10px] font-medium bg-white/20 rounded">
            ⌘N
          </kbd>
        </Button>
      </div>

      {/* Quick Actions — always visible */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <QuickAction
          icon={Plus}
          label="New Product"
          onClick={() => router.push("/account/products/new")}
          variant="primary"
        />
        <QuickAction
          icon={ExternalLink}
          label="View Store"
          href={user.storeSlug ? `/${user.storeSlug}` : "/"}
          external
        />
        <QuickAction
          icon={ShoppingCart}
          label="Orders"
          href="/account/orders"
        />
        <QuickAction
          icon={Users}
          label="Team"
          href="/account/team"
        />
      </div>

      {/* Onboarding Checklist — only when store is new */}
      {!hasProducts && !loading && (
        <Card className="border-emerald-100 bg-gradient-to-r from-emerald-50 to-white">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-zinc-900 mb-1">
                  Launch your store in 4 steps
                </h2>
                <p className="text-sm text-zinc-500 mb-3">
                  Complete these steps to start selling
                </p>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-zinc-900 rounded-full transition-all duration-500"
                      style={{ width: `${checklistProgress}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-zinc-500 shrink-0">
                    {checklist.length}/{CHECKLIST.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {CHECKLIST.map((item) => {
                    const done = checklist.includes(item.key);
                    return (
                      <button
                        key={item.key}
                        onClick={() => toggleChecklist(item.key)}
                        className={cn(
                          "flex items-center gap-3 w-full text-left px-3 py-2 rounded-lg transition-colors",
                          done ? "text-zinc-400" : "text-zinc-700 hover:bg-white/60"
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-zinc-300 shrink-0" />
                        )}
                        <span className={cn("text-sm", done && "line-through")}>
                          {item.label}
                        </span>
                        {!done && (
                          <Link
                            href={item.href}
                            onClick={(e) => e.stopPropagation()}
                            className="ml-auto text-xs font-medium text-zinc-900 hover:underline shrink-0"
                          >
                            Do this
                          </Link>
                        )}
                      </button>
                    );
                  })}
                  {checklist.length >= 3 && (
                    <div className="pt-2">
                      <Link
                        href={user.storeSlug ? `/${user.storeSlug}` : "/"}
                        target="_blank"
                        className="flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Visit your live store
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
              <div className="hidden sm:flex items-center justify-center w-24 h-24 shrink-0">
                <Store className="h-16 w-16 text-emerald-200" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Metric Cards */}
      {(hasProducts || hasOrders) && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard
            icon={DollarSign}
            label="Revenue (7 days)"
            value={formatCurrency(weekRevenue)}
            trend={revenueTrend}
            trendLabel="vs last week"
          />
          <MetricCard
            icon={ShoppingCart}
            label="Orders"
            value={String(weekOrdersCount)}
            subtitle={`${pendingOrders} pending`}
          />
          <MetricCard
            icon={Package}
            label="Products"
            value={String(products.length)}
            subtitle={lowStockProducts > 0 ? `${lowStockProducts} low stock` : undefined}
            alert={lowStockProducts > 0}
          />
          <MetricCard
            icon={Users}
            label="Customers"
            value={String(totalCustomers)}
          />
        </div>
      )}

      {/* Store Health Score */}
      {(hasProducts || hasOrders) && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-sm font-semibold text-zinc-900">Store Health</h3>
                  <span className={cn("text-lg font-bold", healthColor)}>{healthScore}%</span>
                </div>
                <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden mb-3">
                  <div
                    className={cn("h-full rounded-full transition-all duration-500", healthBarColor)}
                    style={{ width: `${healthScore}%` }}
                  />
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {healthItems.map((item) => (
                    <div key={item.key} className="flex flex-col items-center gap-1">
                      <div
                        className={cn(
                          "h-6 w-6 rounded-full flex items-center justify-center",
                          item.done ? "bg-emerald-100" : "bg-zinc-100"
                        )}
                      >
                        {item.done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-zinc-300" />
                        )}
                      </div>
                      <span className={cn("text-[10px] text-center leading-tight", item.done ? "text-zinc-500" : "text-zinc-400")}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {missingItems.length > 0 && (
              <div className="mt-3 pt-3 border-t border-zinc-100">
                <p className="text-[11px] font-medium text-zinc-500 mb-1.5">Suggestions:</p>
                <div className="flex flex-wrap gap-1.5">
                  {!hasProducts && (
                    <button
                      onClick={() => router.push("/account/products/new")}
                      className="text-[10px] px-2 py-1 rounded-md bg-zinc-100 text-zinc-600 hover:bg-zinc-200 transition-colors"
                    >
                      Add products
                    </button>
                  )}
                  {!hasTheme && (
                    <button
                      onClick={() => router.push("/account/theme")}
                      className="text-[10px] px-2 py-1 rounded-md bg-zinc-100 text-zinc-600 hover:bg-zinc-200 transition-colors"
                    >
                      Customize theme
                    </button>
                  )}
                  {!hasContact && (
                    <button
                      onClick={() => router.push("/account/settings")}
                      className="text-[10px] px-2 py-1 rounded-md bg-zinc-100 text-zinc-600 hover:bg-zinc-200 transition-colors"
                    >
                      Add contact info
                    </button>
                  )}
                  {!hasLogo && (
                    <button
                      onClick={() => router.push("/account/settings")}
                      className="text-[10px] px-2 py-1 rounded-md bg-zinc-100 text-zinc-600 hover:bg-zinc-200 transition-colors"
                    >
                      Upload logo
                    </button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main Content Grid */}
      {hasOrders && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Orders */}
          <Card>
            <CardHeader className="flex-row items-center justify-between py-3 px-4">
              <CardTitle className="text-sm">Recent Orders</CardTitle>
              <Link
                href="/account/orders"
                className="text-xs font-medium text-zinc-400 hover:text-zinc-900 transition-colors flex items-center gap-1"
              >
                View all
                <ChevronRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <div className="divide-y divide-zinc-100">
              {orders.slice(0, 5).map((order) => (
                <Link
                  key={order.id}
                  href={`/account/orders/${order.id}`}
                  className="flex items-center justify-between px-4 py-2.5 hover:bg-zinc-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">
                      <ShoppingCart className="h-4 w-4 text-zinc-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 truncate">
                        {order.customer_name || "Guest"}
                      </p>
                      <p className="text-xs text-zinc-400">
                        #{order.id?.slice(-6)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-zinc-900">
                      {formatCurrency(order.total)}
                    </p>
                    <OrderStatusBadge status={order.order_status ?? "pending"} />
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          {/* Products */}
          <Card>
            <CardHeader className="flex-row items-center justify-between py-3 px-4">
              <CardTitle className="text-sm">Products</CardTitle>
              <Link
                href="/account/products"
                className="text-xs font-medium text-zinc-400 hover:text-zinc-900 transition-colors flex items-center gap-1"
              >
                View all
                <ChevronRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <div className="divide-y divide-zinc-100">
              {products.slice(0, 5).map((product) => (
                <Link
                  key={product.id}
                  href={`/account/products/${product.id}`}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-zinc-50 transition-colors"
                >
                  <div className="h-8 w-8 bg-zinc-100 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="h-4 w-4 text-zinc-300" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {(product.stock ?? 0) > 0
                        ? `${product.stock} in stock`
                        : "Out of stock"}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-zinc-900 shrink-0">
                    {formatCurrency(product.sale_price ?? product.price)}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Empty State — no products, no orders */}
      {!hasProducts && !hasOrders && !loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 px-4">
            <div className="h-16 w-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
              <Package className="h-8 w-8 text-zinc-300" />
            </div>
            <h2 className="text-lg font-semibold text-zinc-900 mb-1">
              Your store is ready for products
            </h2>
            <p className="text-sm text-zinc-500 text-center max-w-xs mb-6">
              Add your first product to start receiving orders and tracking your business
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={() => router.push("/account/products/new")}>
                <Plus className="h-4 w-4 mr-1.5" />
                Add First Product
              </Button>
              <Button
                variant="secondary"
                onClick={() => router.push("/account/homepage")}
              >
                <Layout className="h-4 w-4 mr-1.5" />
                Customize Homepage
              </Button>
            </div>
            <div className="flex items-center gap-4 mt-6 text-xs text-zinc-400">
              <Link
                href={user.storeSlug ? `/${user.storeSlug}` : "/"}
                target="_blank"
                className="flex items-center gap-1 hover:text-zinc-600"
              >
                <ExternalLink className="h-3 w-3" />
                View store
              </Link>
              <Link
                href="/account/settings"
                className="flex items-center gap-1 hover:text-zinc-600"
              >
                <Settings className="h-3 w-3" />
                Store settings
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ===== Sub-components ===== */

function QuickAction({
  icon: Icon,
  label,
  onClick,
  href,
  external,
  variant = "default",
}: {
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
  href?: string;
  external?: boolean;
  variant?: "primary" | "default";
}) {
  const classes = cn(
    "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all shrink-0",
    variant === "primary"
      ? "bg-zinc-900 text-white hover:bg-zinc-800"
      : "bg-white border border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 hover:shadow-sm"
  );

  if (href) {
    return (
      <Link
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener" : undefined}
        className={classes}
      >
        <Icon className="h-3.5 w-3.5" />
        {label}
      </Link>
    );
  }

  return (
    <button onClick={onClick} className={classes}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  subtitle,
  trend,
  trendLabel,
  alert,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  subtitle?: string;
  trend?: number;
  trendLabel?: string;
  alert?: boolean;
}) {
  return (
    <Card className={cn(alert && "border-amber-200 bg-amber-50/30")}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center">
            <Icon
              className={cn(
                "h-4 w-4",
                alert ? "text-amber-500" : "text-zinc-500"
              )}
            />
          </div>
          {trend !== undefined && (
            <div
              className={cn(
                "flex items-center gap-1 text-xs font-medium",
                trend >= 0 ? "text-emerald-600" : "text-red-500"
              )}
            >
              <TrendingUp
                className={cn(
                  "h-3 w-3",
                  trend < 0 && "rotate-180"
                )}
              />
              {trend > 0 ? "+" : ""}
              {trend}%
            </div>
          )}
        </div>
        <p className="text-xs text-zinc-400 mb-0.5">{label}</p>
        <div className="flex items-baseline gap-2">
          <p className="text-lg font-bold text-zinc-900">{value}</p>
          {subtitle && (
            <span
              className={cn(
                "text-xs",
                alert ? "text-amber-600 font-medium" : "text-zinc-400"
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
        {trendLabel && (
          <p className="text-[10px] text-zinc-300 mt-0.5">{trendLabel}</p>
        )}
      </CardContent>
    </Card>
  );
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_confirmation: "Pending",
  created: "New",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

function OrderStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    delivered: "bg-emerald-50 text-emerald-700",
    shipped: "bg-violet-50 text-violet-700",
    cancelled: "bg-red-50 text-red-700",
    returned: "bg-orange-50 text-orange-700",
    pending_confirmation: "bg-amber-50 text-amber-700",
  };
  return (
    <span
      className={cn(
        "inline-block text-[10px] px-1.5 py-0.5 rounded-full font-medium capitalize",
        colors[status] || "bg-amber-50 text-amber-700"
      )}
    >
      {ORDER_STATUS_LABELS[status] || status}
    </span>
  );
}
