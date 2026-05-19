"use client";

import { useState, useCallback } from "react";
import { Megaphone, Plus, RefreshCw, Pencil, Trash2, TrendingUp, Eye, MousePointer, ShoppingBag, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

type Campaign = {
  id: string;
  name: string;
  channel: string;
  status: string;
  budget: string;
  spend: string;
  impressions: number;
  clicks: number;
  conversions: number;
  notes: string | null;
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
};

type ChannelMeta = Record<string, { label: string; color: string }>;

const CHANNEL_META: ChannelMeta = {
  meta: { label: "Meta / Facebook", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  tiktok: { label: "TikTok", color: "bg-pink-500/10 text-pink-400 border-pink-500/20" },
  google: { label: "Google Ads", color: "bg-red-500/10 text-red-400 border-red-500/20" },
  email: { label: "Email", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  whatsapp: { label: "WhatsApp", color: "bg-green-500/10 text-green-400 border-green-500/20" },
  other: { label: "Other", color: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" },
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  draft: { label: "Draft", color: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" },
  active: { label: "Active", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  paused: { label: "Paused", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  completed: { label: "Completed", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
};

function formatCurrency(val: string | number) {
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(n)) return "Rs. 0";
  return `Rs. ${n.toLocaleString()}`;
}

function ctr(clicks: number, impressions: number) {
  if (!impressions) return "0%";
  return `${((clicks / impressions) * 100).toFixed(1)}%`;
}

function roas(spend: number | string, revenue: number) {
  const s = typeof spend === "string" ? parseFloat(spend) : spend;
  if (!s) return "—";
  return `${(revenue / s).toFixed(1)}x`;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState({ name: "", channel: "meta", status: "draft", budget: "", spend: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      const data = await authFetch("/stores/my/campaigns") as { campaigns: Campaign[] };
      setCampaigns(data.campaigns ?? []);
    } catch { setCampaigns([]); }
    finally { setLoading(false); }
  }, []);

  const [mounted, setMounted] = useState(false);
  if (!mounted) { setMounted(true); fetchCampaigns(); }

  function openNew() {
    setEditing(null);
    setForm({ name: "", channel: "meta", status: "draft", budget: "", spend: "", notes: "" });
    setShowForm(true);
  }

  function openEdit(c: Campaign) {
    setEditing(c);
    setForm({ name: c.name, channel: c.channel, status: c.status, budget: c.budget, spend: c.spend, notes: c.notes ?? "" });
    setShowForm(true);
  }

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        const data = await authFetch(`/stores/my/campaigns/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        }) as Campaign;
        setCampaigns((prev) => prev.map((c) => c.id === editing.id ? data : c));
      } else {
        const data = await authFetch("/stores/my/campaigns", {
          method: "POST",
          body: JSON.stringify(form),
        }) as Campaign;
        setCampaigns((prev) => [data, ...prev]);
      }
      setShowForm(false);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to save");
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this campaign?")) return;
    try {
      await authFetch(`/stores/my/campaigns/${id}`, { method: "DELETE" });
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  const totalBudget = campaigns.reduce((s, c) => s + parseFloat(c.budget || "0"), 0);
  const totalSpend = campaigns.reduce((s, c) => s + parseFloat(c.spend || "0"), 0);
  const totalImpressions = campaigns.reduce((s, c) => s + (c.impressions || 0), 0);
  const totalClicks = campaigns.reduce((s, c) => s + (c.clicks || 0), 0);
  const totalConversions = campaigns.reduce((s, c) => s + (c.conversions || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Marketing Campaigns</h1>
          <p className="mt-1 text-sm text-zinc-500">Track ad spend and performance across channels</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchCampaigns} variant="ghost" className="text-zinc-500">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={openNew} className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <Plus className="h-4 w-4" /> New Campaign
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
          <p className="text-xs text-zinc-500">Total Budget</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{formatCurrency(totalBudget)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
          <p className="text-xs text-zinc-500">Total Spend</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{formatCurrency(totalSpend)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
          <p className="text-xs text-zinc-500">Impressions</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{totalImpressions.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
          <p className="text-xs text-zinc-500">Clicks</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{totalClicks.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
          <p className="text-xs text-zinc-500">Conversions</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{totalConversions.toLocaleString()}</p>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-zinc-400" /></div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-12">
          <Megaphone className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
          <p className="text-sm text-zinc-500">No campaigns yet. Create your first campaign to start tracking ad performance.</p>
          <Button onClick={openNew} className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white">
            <Plus className="h-4 w-4" /> Create Campaign
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
                <th className="text-left p-3 font-medium text-zinc-500">Campaign</th>
                <th className="text-left p-3 font-medium text-zinc-500">Channel</th>
                <th className="text-left p-3 font-medium text-zinc-500">Status</th>
                <th className="text-right p-3 font-medium text-zinc-500">Budget</th>
                <th className="text-right p-3 font-medium text-zinc-500">Spend</th>
                <th className="text-right p-3 font-medium text-zinc-500">Impr.</th>
                <th className="text-right p-3 font-medium text-zinc-500">CTR</th>
                <th className="text-right p-3 font-medium text-zinc-500">Conv.</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => {
                const chMeta = CHANNEL_META[c.channel] ?? CHANNEL_META.other;
                const stMeta = STATUS_META[c.status] ?? STATUS_META.draft;
                return (
                  <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-700/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                    <td className="p-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{c.name}</p>
                      {c.notes && <p className="text-xs text-zinc-500 mt-0.5 truncate max-w-48">{c.notes}</p>}
                    </td>
                    <td className="p-3">
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded border", chMeta.color)}>{chMeta.label}</span>
                    </td>
                    <td className="p-3">
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded border", stMeta.color)}>{stMeta.label}</span>
                    </td>
                    <td className="p-3 text-right font-medium text-zinc-700 dark:text-zinc-300">{formatCurrency(c.budget)}</td>
                    <td className="p-3 text-right font-medium text-zinc-700 dark:text-zinc-300">{formatCurrency(c.spend)}</td>
                    <td className="p-3 text-right text-zinc-500">{c.impressions?.toLocaleString() ?? "—"}</td>
                    <td className="p-3 text-right text-zinc-500">{ctr(c.clicks ?? 0, c.impressions ?? 0)}</td>
                    <td className="p-3 text-right font-medium text-emerald-600">{c.conversions ?? 0}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-zinc-500 hover:text-red-500">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Campaign" : "New Campaign"}</DialogTitle>
            <DialogDescription>Track marketing performance across channels</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 mb-1 block">Campaign Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Summer Sale 2026" className="bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Channel</label>
                <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="w-full h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 text-sm">
                  <option value="meta">Meta / Facebook</option>
                  <option value="tiktok">TikTok</option>
                  <option value="google">Google Ads</option>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 text-sm">
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Budget (PKR)</label>
                <Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="10000" className="bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700" />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Spend (PKR)</label>
                <Input type="number" value={form.spend} onChange={(e) => setForm({ ...form, spend: e.target.value })} placeholder="0" className="bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 mb-1 block">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Campaign notes..." rows={2} className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm resize-none outline-none" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowForm(false)} className="text-zinc-500">Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name.trim()} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? "Save Changes" : "Create Campaign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}