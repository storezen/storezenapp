"use client";

import { useState, useCallback } from "react";
import { Flag, Lightbulb, Zap, Shield, Globe, Smartphone, Cpu, RefreshCw, Plus, Search, Trash2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type FeatureFlag = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  enabled: boolean;
  category: "beta" | "experimental" | "general" | "deprecated" | "infra";
  rolloutPercent: number;
};

type NewFlagForm = {
  key: string;
  name: string;
  description: string;
  category: string;
};

const CATEGORY_META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  beta: { icon: Lightbulb, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  experimental: { icon: Zap, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
  general: { icon: Globe, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  deprecated: { icon: Shield, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
  infra: { icon: Cpu, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
};

const CATEGORY_FILTERS = ["all", "beta", "experimental", "general", "deprecated", "infra"] as const;

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [saving, setSaving] = useState<string | null>(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newForm, setNewForm] = useState<NewFlagForm>({ key: "", name: "", description: "", category: "general" });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFlags = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/admin/feature-flags") as { flags: FeatureFlag[] };
      setFlags(data.flags);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fetchFlags, [fetchFlags]);

  // Load on mount
  const [mounted, setMounted] = useState(false);
  if (!mounted) {
    setMounted(true);
    load();
  }

  const filtered = flags.filter((f) => {
    if (category !== "all" && f.category !== category) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!f.name.toLowerCase().includes(q) && !f.key.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  async function toggleFlag(id: string, currentEnabled: boolean) {
    setSaving(id);
    try {
      const data = await apiFetch(`/admin/feature-flags/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !currentEnabled }),
      }) as { flag: FeatureFlag };
      setFlags((prev) => prev.map((f) => f.id === id ? data.flag : f));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to update");
    } finally {
      setSaving(null);
    }
  }

  async function updateRollout(id: string, rolloutPercent: number) {
    setSaving(id);
    try {
      const data = await apiFetch(`/admin/feature-flags/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ rolloutPercent }),
      }) as { flag: FeatureFlag };
      setFlags((prev) => prev.map((f) => f.id === id ? data.flag : f));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to update");
    } finally {
      setSaving(null);
    }
  }

  async function deleteFlag(id: string) {
    if (!confirm("Delete this flag?")) return;
    try {
      await apiFetch(`/admin/feature-flags/${id}`, { method: "DELETE" });
      setFlags((prev) => prev.filter((f) => f.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  async function createFlag() {
    if (!newForm.key || !newForm.name) return;
    setCreating(true);
    try {
      const data = await apiFetch("/admin/feature-flags", {
        method: "POST",
        body: JSON.stringify(newForm),
      }) as { flag: FeatureFlag };
      setFlags((prev) => [...prev, data.flag]);
      setShowNewDialog(false);
      setNewForm({ key: "", name: "", description: "", category: "general" });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  const enabledCount = flags.filter((f) => f.enabled).length;
  const betaCount = flags.filter((f) => f.category === "beta").length;
  const partialCount = flags.filter((f) => f.enabled && f.rolloutPercent < 100).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Feature Flags</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Toggle platform features and manage rollouts</p>
        </div>
        <Button onClick={() => setShowNewDialog(true)} className="flex items-center gap-2 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 border border-zinc-700/50">
          <Plus className="h-4 w-4" />
          New Flag
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-zinc-100">{flags.length}</p>
          <p className="text-xs text-zinc-500">Total Flags</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-emerald-400">{enabledCount}</p>
          <p className="text-xs text-zinc-500">Active</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-amber-400">{betaCount}</p>
          <p className="text-xs text-zinc-500">Beta</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="text-2xl font-extrabold text-zinc-100">{partialCount}</p>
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
        <button onClick={load} className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Flags List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-sm text-red-400">{error}</p>
          <button onClick={load} className="mt-2 text-xs text-zinc-500 hover:text-zinc-300">Retry</button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((flag) => {
            const cat = CATEGORY_META[flag.category] ?? CATEGORY_META.general;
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
                        disabled={saving === flag.id}
                        className="w-20 h-1"
                      />
                      <span className="text-xs text-zinc-500 w-8 text-right">{flag.rolloutPercent}%</span>
                    </div>
                    <button
                      onClick={() => toggleFlag(flag.id, flag.enabled)}
                      disabled={saving === flag.id}
                      className={cn(
                        "relative h-6 w-11 rounded-full transition-colors",
                        flag.enabled ? "bg-emerald-500" : "bg-zinc-700"
                      )}
                    >
                      {saving === flag.id ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loader2 className="h-3 w-3 animate-spin text-white" />
                        </div>
                      ) : (
                        <div
                          className={cn(
                            "absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                            flag.enabled ? "translate-x-6" : "translate-x-1"
                          )}
                        />
                      )}
                    </button>
                    <button
                      onClick={() => deleteFlag(flag.id)}
                      className="p-1.5 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-zinc-800"
                    >
                      <Trash2 className="h-4 w-4" />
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
      )}

      {/* New Flag Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Feature Flag</DialogTitle>
            <DialogDescription>Create a new feature flag to control platform features.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 mb-1 block">Key</label>
              <Input
                value={newForm.key}
                onChange={(e) => setNewForm({ ...newForm, key: e.target.value })}
                placeholder="feature.my_feature"
                className="bg-zinc-800 border-zinc-700 text-zinc-200"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 mb-1 block">Name</label>
              <Input
                value={newForm.name}
                onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                placeholder="My Feature"
                className="bg-zinc-800 border-zinc-700 text-zinc-200"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 mb-1 block">Description</label>
              <Input
                value={newForm.description}
                onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                placeholder="Description of the feature"
                className="bg-zinc-800 border-zinc-700 text-zinc-200"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 mb-1 block">Category</label>
              <select
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                className="w-full h-9 rounded-lg bg-zinc-800 border border-zinc-700 px-3 text-sm text-zinc-200 outline-none focus:border-zinc-600"
              >
                <option value="general">General</option>
                <option value="beta">Beta</option>
                <option value="experimental">Experimental</option>
                <option value="deprecated">Deprecated</option>
                <option value="infra">Infrastructure</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNewDialog(false)} className="text-zinc-400">Cancel</Button>
            <Button onClick={createFlag} disabled={creating || !newForm.key || !newForm.name} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Flag"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}