"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Store,
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  Zap,
  Sun,
  Moon,
  Package,
  Settings,
  Layout,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  BarChart3,
  Activity,
  Cable,
  ScrollText,
  Flag,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { AdminUIProvider, useAdminUI } from "@/contexts/AdminUIContext";
import { GlobalLoadingOverlay } from "@/components/ui/notifications/loading-states";
import { cn } from "@/lib/utils";

const MAX_VISIBLE = 6;

const NAV_SECTIONS = [
  {
    label: "Main",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/stores", label: "Stores", icon: Store },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/cms", label: "CMS Moderation", icon: Layout },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/billing", label: "Billing", icon: DollarSign },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/integrations", label: "Integrations", icon: Cable },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/logs", label: "System Logs", icon: ScrollText },
      { href: "/admin/feature-flags", label: "Feature Flags", icon: Flag },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    "Main": true,
    "Operations": false,
    "System": false,
  });

  useEffect(() => {
    if (pathname === "/admin/login") return;
    if (!loading && !user) router.push("/admin/login");
    if (!loading && user && !user.isAdmin && user.plan !== "admin") router.push("/account");
  }, [user, loading, router, pathname]);

  useEffect(() => {
    // Auto-expand the section containing current route
    for (const section of NAV_SECTIONS) {
      for (const item of section.items) {
        if (item.exact && pathname === item.href) {
          setExpandedSections((s) => ({ ...s, [section.label]: true }));
        } else if (!item.exact && pathname.startsWith(item.href)) {
          setExpandedSections((s) => ({ ...s, [section.label]: true }));
        }
      }
    }
  }, [pathname]);

    function ThemeToggleButton() {
    const { theme, toggleTheme } = useTheme();
    return (
      <button
        onClick={toggleTheme}
        className="p-1.5 hover:bg-zinc-800 rounded-lg transition-colors"
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? <Sun className="h-5 w-5 text-zinc-400" /> : <Moon className="h-5 w-5 text-zinc-400" />}
      </button>
    );
  }

  function handleLogout() {
    logout();
    document.cookie = "admin_token=; path=/; max-age=0";
    router.push("/");
  }

  function AdminToastRenderer() {
    const { toasts, dismiss } = useAdminUI();
    if (toasts.length === 0) return null;
    return (
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 shadow-xl"
          >
            <p className="text-sm text-zinc-200 flex-1">{t.message}</p>
            <button onClick={() => dismiss(t.id)} className="text-zinc-500 hover:text-zinc-300 shrink-0">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    );
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  function toggleSection(label: string) {
    setExpandedSections((s) => ({ ...s, [label]: !s[label] }));
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-950">
        <div className="flex items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" />
          <span className="text-sm text-zinc-500">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    if (pathname === "/admin/login") return <>{children}</>;
    return null;
  }

  const renderSidebarContent = (collapsed: boolean) => (
    <>
      {/* Logo */}
      <div className={cn(
        "flex h-14 items-center border-b border-zinc-800/50",
        collapsed ? "justify-center px-2" : "px-4 gap-2.5"
      )}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 shadow-sm">
          <Zap className="h-4 w-4 text-zinc-300" strokeWidth={2.5} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-zinc-100 truncate">Admin Panel</p>
            <p className="text-[10px] text-zinc-500 truncate">Platform Control</p>
          </div>
        )}
      </div>

      {/* Nav Sections */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {NAV_SECTIONS.map((section) => {
          const sectionActive = section.items.some((item) => isActive(item.href, item.exact));
          const isExpanded = expandedSections[section.label];
          return (
            <div key={section.label}>
              {!collapsed && (
                <button
                  onClick={() => toggleSection(section.label)}
                  className={cn(
                    "flex items-center justify-between w-full px-2.5 py-1.5 rounded text-[11px] font-semibold uppercase tracking-wider transition-colors",
                    sectionActive ? "text-zinc-300" : "text-zinc-600 hover:text-zinc-400"
                  )}
                >
                  {section.label}
                  <ChevronRight className={cn("h-3 w-3 transition-transform", isExpanded && "rotate-90")} strokeWidth={2} />
                </button>
              )}
              {(isExpanded || collapsed) && (
                <div className={cn("space-y-0.5", collapsed ? "" : "mt-0.5")}>
                  {section.items.map((item) => {
                    const active = isActive(item.href, item.exact);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150",
                          active
                            ? "bg-zinc-800 text-zinc-100 shadow-sm"
                            : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200",
                          collapsed && "justify-center px-0"
                        )}
                        title={collapsed ? item.label : undefined}
                      >
                        <item.icon className={cn("h-4.5 w-4.5 shrink-0", active ? "text-zinc-100" : "text-zinc-500")} />
                        {!collapsed && <span>{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Collapse Button */}
      <div className="p-2 border-t border-zinc-800/50">
        <button
          onClick={() => setSidebarCollapsed(!collapsed)}
          className={cn(
            "flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-sm text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300 transition-colors",
            collapsed && "justify-center"
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-4.5 w-4.5" />
          ) : (
            <>
              <ChevronLeft className="h-4.5 w-4.5" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>

      {/* User Section */}
      <div className={cn(
        "p-2 border-t border-zinc-800/50",
        collapsed ? "flex justify-center" : ""
      )}>
        {collapsed ? (
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"
            title="Logout"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-zinc-800 flex items-center justify-center">
              <span className="text-xs font-semibold text-zinc-400">
                {user.name?.charAt(0) || "A"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-zinc-200 truncate">{user.name}</p>
              <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <AdminUIProvider>
    <div className="flex h-screen bg-zinc-950">
      {/* Desktop Sidebar */}
      <aside className={cn(
        "hidden lg:flex flex-col bg-zinc-900/60 border-r border-zinc-800/50 transition-all duration-200",
        sidebarCollapsed ? "w-16" : "w-60"
      )}>
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-zinc-900 border-r border-zinc-800 transform transition-transform lg:hidden",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-14 items-center justify-between px-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800">
              <Zap className="h-4 w-4 text-zinc-300" />
            </div>
            <p className="font-bold text-zinc-100">Admin Panel</p>
          </div>
          <button onClick={() => setMobileOpen(false)} className="p-1.5 text-zinc-500 hover:text-zinc-300">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="p-2 space-y-1 overflow-y-auto h-[calc(100%-3.5rem)]">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-2">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                {section.label}
              </p>
              {section.items.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium",
                      active ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
                    )}
                  >
                    <item.icon className="h-4.5 w-4.5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
          <div className="border-t border-zinc-800 pt-2 mt-2">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut className="h-4.5 w-4.5" />
              Sign Out
            </button>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="flex h-14 items-center justify-between px-4 bg-zinc-900/40 border-b border-zinc-800/50 lg:px-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Search Bar */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-zinc-800/50 border border-zinc-700/50 rounded-lg w-64">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Search..."
                className="flex-1 bg-transparent text-sm text-zinc-300 placeholder-zinc-500 outline-none"
              />
              <kbd className="text-[10px] text-zinc-600 bg-zinc-800 px-1.5 py-0.5 rounded">⌘K</kbd>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Theme Toggle */}
            <ThemeToggleButton />
            {/* Notifications */}
            <button className="relative p-1.5 hover:bg-zinc-800 rounded-lg transition-colors">
              <Bell className="h-5 w-5 text-zinc-400" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full" />
            </button>

            {/* Quick Add */}
            <button className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 text-zinc-200 text-sm font-medium rounded-lg hover:bg-zinc-700 transition-colors border border-zinc-700/50">
              <Package className="h-4 w-4" />
              <span>Quick Add</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-4 lg:p-5">
          {children}
        </main>
      </div>
      <AdminToastRenderer />
      <GlobalLoadingOverlay variant="dark" />
    </div>
    </AdminUIProvider>
  );
}
