"use client";

import { useState } from "react";
import { Flag, Lightbulb, Zap, Shield, Globe, Smartphone, Cpu, RefreshCw, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type FeatureFlag = {
  id: string;
  name: string;
  description: string;
  key: string;
  enabled: boolean;
  category: "beta" | "experimental" | "general" | "deprecated" | "infra";
  rolloutPercent: number;
};

const INITIAL_FLAGS: FeatureFlag[] = [
  { id: "1", name: "AI Product Recommendations", description: "Enable AI-powered product suggestions on storefronts", key: "feature.ai_recommendations", enabled: false, category: "beta", rolloutPercent: 10 },
  { id: "2", name: "Multi-Currency Checkout", description: "Allow customers to pay in USD, PKR, INR", key: "feature.multi_currency", enabled: false, category: "experimental", rolloutPercent: 5 },
  { id: "3", name: "Dark Mode Storefront", description: "Customer-facing dark mode toggle", key: "feature.storefront_dark_mode", enabled: true, category: "beta", rolloutPercent: 50 },
  { id: "4", name: "WhatsApp Order Notifications", description: "Real-time order updates via WhatsApp", key: "feature.whatsapp_notifications", enabled: true, category: "general", rolloutPercent: 100 },
  { id: "5", name: "Store Analytics Dashboard", description: "Analytics dashboard for store owners", key: "feature.store_analytics", enabled: true, category: "general", rolloutPercent: 100 },
  { id: "6", name: "Bulk Product Import", description: "CSV/Excel product bulk import", key: "feature.bulk_import", enabled: true, category: "general", rolloutPercent: 100 },
  { id: "7", name: "Subscription Plans", description: "Paid subscription tiers for stores", key: "feature.subscriptions", enabled: true, category: "general", rolloutPercent: 100 },
  { id: "8", name: "Legacy Search Provider", description: "Old search engine (replaced by Algolia)", key: "feature.legacy_search", enabled: false, category: "deprecated", rolloutPercent: 0 },
  { id: "9", name: "New Checkout Flow", description: "Redesigned checkout experience", key: "feature.new_checkout", enabled: false, category: "beta", rolloutPercent: 25 },
  { id: "10", name: "Redis Caching Layer", description: "Enable Redis for API response caching", key: "infra.redis_cache", enabled: true, category: "infra", rolloutPercent: 100 },
];

const CATEGORY_META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  beta: { icon: Lightbulb, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  experimental: { icon: Zap, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
  general: { icon: Globe, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  deprecated: { icon: Shield, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
  infra: { icon: Cpu, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
};

const CATEGORY_FILTERS = ["all", "beta", "experimental", "general", "deprecated", "infra"] as const;

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState(INITIAL_FLAGS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [saving, setSaving] = useState<string | null>(null);

  const filtered = flags.filter((f) => {
    if (category !== "all" && f.category !== category) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!f.name.toLowerCase().includes(q) && !f.key.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  function toggleFlag(id: string) {
    setSaving(id);
    setFlags((prev) => prev.map((f) => f.id === id ? { ...f, enabled: !f.enabled } : f));
    setTimeout(() => setSaving(null), 300);
  }

  function updateRollout(id: string, percent: number) {
    setFlags((prev) => prev.map((f) => f.id === id ? { ...f, rolloutPercent: percent } : f));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Feature Flags</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Toggle platform features and manage rollouts</p>
        </div>
        <button className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700 border border-zinc-700/50">
          <Plus className="h-4 w-4" />
          New Flag
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-zinc-100">{flags.length}</p>
          <p className="text-xs text-zinc-500">Total Flags</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-emerald-400">{flags.filter((f) => f.enabled).length}</p>
          <p className="text-xs text-zinc-500">Active</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-amber-400">{flags.filter((f) => f.category === "beta").length}</p>
          <p className="text-xs text-zinc-500">Beta</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-zinc-100">{flags.filter((f) => f.enabled && f.rolloutPercent < 100).length}</p>
          <p className="text-xs text-zinc-500">Partial Rollout</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search flags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-lg bg-zinc-800 border border-zinc-700 pl-9 pr-3 text-sm text-zinc-300 placeholder-zinc-500 outline-none focus:border-zinc-600"
          />
        </div>
        <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
          {CATEGORY_FILTERS.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn("px-2.5 py-1 text-xs font-medium rounded", category === c ? "bg-zinc-800 text-zinc-200" : "text-zinc-500 hover:text-zinc-300")}
            >
              {c === "all" ? "All" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Flags List */}
      <div className="space-y-2">
        {filtered.map((flag) => {
          const cat = CATEGORY_META[flag.category];
          const CatIcon = cat.icon;
          return (
            <div key={flag.id} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg border shrink-0", cat.bg)}>
                    <CatIcon className={cn("h-4.5 w-4.5", cat.color)} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-zinc-200">{flag.name}</h3>
                      <span className={cn("text-[10px] font-semibold uppercase tracking-wide rounded px-1.5 py-0.5 border", cat.bg, cat.color)}>
                        {flag.category}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{flag.description}</p>
                    <code className="text-[10px] text-zinc-600 mt-1 inline-block bg-zinc-800 px-1.5 py-0.5 rounded">{flag.key}</code>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={flag.rolloutPercent}
                      onChange={(e) => updateRollout(flag.id, Number(e.target.value))}
                      className="w-20 h-1"
                    />
                    <span className="text-xs text-zinc-500 w-8 text-right">{flag.rolloutPercent}%</span>
                  </div>
                  <button
                    onClick={() => toggleFlag(flag.id)}
                    className={cn(
                      "relative h-6 w-11 rounded-full transition-colors",
                      flag.enabled ? "bg-emerald-500" : "bg-zinc-700"
                    )}
                  >
                    <div
                      className={cn(
                        "absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                        flag.enabled ? "translate-x-6" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-zinc-500">No flags match your filters</div>
        )}
      </div>
    </div>
  );
}
