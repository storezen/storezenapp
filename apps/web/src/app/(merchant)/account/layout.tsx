"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, redirect } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  BarChart3,
  FileText,
  Layout,
  Settings,
  Truck,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Store,
  CreditCard,
  Palette,
  Code2,
  Zap,
  ChevronRight,
  Circle,
  CheckCircle2,
  Sparkles,
  Sun,
  Moon,
  Percent,
  Boxes,
  Star,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { authFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
}

const navGroups: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/account", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/account/orders", label: "Orders", icon: ShoppingCart },
      { href: "/account/products", label: "Products", icon: Package },
      { href: "/account/inventory", label: "Inventory", icon: Boxes },
      { href: "/account/reviews", label: "Reviews", icon: Star },
      { href: "/account/customers", label: "Customers", icon: Users },
    ],
  },
  {
    title: "Insights",
    items: [
      { href: "/account/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/account/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    title: "Channel",
    items: [
      { href: "/account/homepage", label: "Homepage", icon: Layout },
      { href: "/account/theme", label: "Theme", icon: Palette },
    ],
  },
  {
    title: "Marketing",
    items: [
      { href: "/account/discounts", label: "Discounts", icon: Percent },
      { href: "/account/campaigns", label: "Campaigns", icon: Zap },
    ],
  },
  {
    title: "Settings",
    items: [
      { href: "/account/team", label: "Team", icon: Users },
      { href: "/account/developers", label: "Developers", icon: Code2 },
      { href: "/account/shipping", label: "Shipping", icon: Truck },
      { href: "/account/media", label: "Media", icon: Zap },
      { href: "/account/billing", label: "Billing", icon: CreditCard },
      { href: "/account/settings", label: "Settings", icon: Settings },
    ],
  },
];

const bottomNav: NavItem[] = [
  { href: "/account", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/account/orders", label: "Orders", icon: ShoppingCart },
  { href: "/account/products", label: "Products", icon: Package },
  { href: "/account/customers", label: "Customers", icon: Users },
  { href: "/account/settings", label: "Settings", icon: Settings },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(true);
  const [storesExpanded, setStoresExpanded] = useState(true);

  // Render-time redirect (no flash)
  if (!loading && !user) {
    redirect("/login");
  }
  if (!loading && user && (user.isAdmin || user.plan === "admin")) {
    redirect("/admin");
  }

  useEffect(() => {
    if (user?.storeId) {
      authFetch("/products?limit=1").then((r) => {
        const data = r as { products?: unknown[] };
        setProductCount(data.products?.length ?? 0);
      }).catch(() => {});
    }
  }, [user?.storeId]);

  useEffect(() => {
    setOnboardingDismissed(localStorage.getItem("onboarding_dismissed") === "true");
  }, []);

  function handleLogout() {
    logout();
    router.push("/");
  }

  function dismissOnboarding() {
    localStorage.setItem("onboarding_dismissed", "true");
    setOnboardingDismissed(true);
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  function ThemeToggleBtn() {
    const { theme, toggleTheme } = useTheme();
    return (
      <button
        onClick={toggleTheme}
        className="p-1.5 hover:bg-zinc-100 rounded-lg transition-colors"
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? <Sun className="h-4 w-4 text-zinc-500" /> : <Moon className="h-4 w-4 text-zinc-500" />}
      </button>
    );
  }

  const hasProducts = productCount !== null && productCount > 0;
  const isSetup = pathname.startsWith("/setup");

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-900 border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  const planBadge = (user.plan || "free") === "free"
    ? { label: "Free", color: "bg-zinc-100 text-zinc-600" }
    : user.plan === "starter"
    ? { label: "Starter", color: "bg-blue-100 text-blue-700" }
    : user.plan === "growth"
    ? { label: "Growth", color: "bg-emerald-100 text-emerald-700" }
    : { label: "Enterprise", color: "bg-violet-100 text-violet-700" };

  return (
    <div className="flex h-screen bg-zinc-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 bg-white border-r border-zinc-200">
        {/* Store Header */}
        <div className="flex h-14 items-center gap-2.5 px-4 border-b border-zinc-100">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-zinc-800 to-zinc-900 shadow-sm shrink-0">
            <Store className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-semibold text-zinc-900 truncate leading-tight">
                {user.name || "My Store"}
              </p>
            </div>
            <span className={cn("inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-full mt-0.5", planBadge.color)}>
              {planBadge.label}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
          {navGroups.map((group, gi) => (
            <div key={gi}>
              {group.title && (
                <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all",
                        active
                          ? "bg-zinc-900 text-white shadow-sm"
                          : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Getting Started Widget */}
        {!hasProducts && !isSetup && !onboardingDismissed && (
          <div className="mx-2.5 mb-3 p-3.5 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-800 shadow-sm">
            <button onClick={dismissOnboarding} className="float-right text-zinc-500 hover:text-zinc-300 transition-colors">
              <X className="h-3 w-3" />
            </button>
            <div className="flex items-center gap-2 mb-2.5">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <p className="text-xs font-bold text-white">Getting Started</p>
            </div>
            <div className="space-y-2">
              <Link href="/account/products/new" className="flex items-center gap-2 text-[11px] text-zinc-300 hover:text-white transition-colors">
                <div className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />
                Add your first product
              </Link>
              <Link href="/account/homepage" className="flex items-center gap-2 text-[11px] text-zinc-300 hover:text-white transition-colors">
                <div className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />
                Customize homepage
              </Link>
              <Link href="/account/settings" className="flex items-center gap-2 text-[11px] text-zinc-300 hover:text-white transition-colors">
                <div className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />
                Set up delivery
              </Link>
              <Link href={user.storeSlug ? `/${user.storeSlug}` : "/"} className="flex items-center gap-2 text-[11px] text-zinc-300 hover:text-white transition-colors">
                <div className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />
                Share your store
              </Link>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-700">
              <span className="text-[10px] text-zinc-500">Complete all 4 steps to go live</span>
            </div>
          </div>
        )}

        {/* Bottom Section */}
        <div className="p-2.5 border-t border-zinc-100 space-y-1.5">
          <Link
            href={user.storeSlug ? `/${user.storeSlug}` : "/"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors shadow-sm"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="flex-1">View My Store</span>
            <ChevronRight className="h-3 w-3 text-zinc-400" />
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-sm text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Mobile Drawer */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-white transform transition-transform lg:hidden shadow-xl",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-14 items-center justify-between px-4 border-b border-zinc-100">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900">
              <Store className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-semibold text-sm text-zinc-900 truncate max-w-[160px]">{user.name || "My Store"}</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="p-1.5 hover:bg-zinc-100 rounded-lg">
            <X className="h-4 w-4 text-zinc-400" />
          </button>
        </div>
        <nav className="p-3 space-y-5 overflow-y-auto h-[calc(100vh-3.5rem)]">
          {navGroups.map((group, gi) => (
            <div key={gi}>
              {group.title && (
                <p className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2.5 rounded-lg text-sm font-medium",
                        active ? "bg-zinc-900 text-white" : "text-zinc-600"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex h-14 items-center justify-between px-4 bg-white border-b border-zinc-200 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-zinc-100 rounded-lg -ml-2"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5 text-zinc-500" />
            </button>
            <Link
              href={user.storeSlug ? `/${user.storeSlug}` : "/"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg hover:bg-zinc-800 transition-colors shadow-sm"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View My Store
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggleBtn />
            <span className="text-xs text-zinc-400 hidden sm:block">{user.email}</span>
            <button
              onClick={handleLogout}
              className="text-xs text-zinc-400 hover:text-red-500 transition-colors"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-6 pb-20 lg:pb-6">
          {children}
        </main>

        {/* Mobile Bottom Nav */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-white border-t border-zinc-200 safe-bottom">
          <div className="flex items-center justify-around h-14">
            {bottomNav.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors",
                    active ? "text-zinc-900" : "text-zinc-400"
                  )}
                >
                  {active && <div className="h-0.5 w-6 rounded-full bg-zinc-900 mb-0.5" />}
                  <item.icon className={cn("h-5 w-5", active ? "text-zinc-900" : "text-zinc-400")} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
