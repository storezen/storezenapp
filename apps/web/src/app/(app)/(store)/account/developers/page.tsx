"use client";

import { useState, useEffect } from "react";
import { Key, Webhook, Copy, Check, Eye, EyeOff, Trash2, Plus, RefreshCw } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ── API Keys Tab ──────────────────────────────────────────────────────────

function ApiKeysTab() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newKey, setNewKey] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchKeys = () => {
    authFetch("/developers/api-keys")
      .then((r: unknown) => setKeys((r as { keys: any[] }).keys ?? []))
      .catch(() => setKeys([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchKeys(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const res = await authFetch("/developers/api-keys", {
        method: "POST", body: JSON.stringify({ name: newName }),
      }) as any;
      setNewKey(res.key);
      setNewName("");
      fetchKeys();
    } catch {}
  }

  async function handleRevoke(id: string) {
    if (!confirm("Revoke this API key?")) return;
    try {
      await authFetch(`/developers/api-keys/${id}`, { method: "DELETE" });
      setKeys(keys.filter((k) => k.id !== id));
    } catch {}
  }

  if (newKey) {
    return (
      <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-6 text-center">
        <Check className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
        <p className="text-sm font-semibold text-emerald-800 mb-1">API Key created</p>
        <p className="text-xs text-emerald-600 mb-3">Copy this key now. You won&apos;t see it again.</p>
        <div className="flex items-center gap-2 bg-white rounded-lg border border-emerald-200 p-2 mb-3">
          <code className="flex-1 text-xs font-mono text-zinc-700 truncate px-2">{newKey}</code>
          <button onClick={() => { navigator.clipboard.writeText(newKey); setCopied(true); }} className="shrink-0 p-1.5 hover:bg-emerald-100 rounded-lg">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4 text-zinc-400" />}
          </button>
        </div>
        <Button size="sm" variant="outline" onClick={() => { setNewKey(""); setCopied(false); setShowNew(false); }}>Done</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-zinc-500">{keys.length} key{keys.length !== 1 ? "s" : ""}</p>
        <Button size="sm" className="gap-1.5 text-xs" onClick={() => setShowNew(!showNew)}>
          <Plus className="h-3.5 w-3.5" />
          New Key
        </Button>
      </div>

      {showNew && (
        <form onSubmit={handleCreate} className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
          <Input placeholder="Key name (e.g. Production)" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          <Button type="submit" size="sm">Generate key</Button>
        </form>
      )}

      {loading ? (
        <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-14 bg-zinc-100 rounded-xl animate-pulse" />)}</div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Key className="h-8 w-8 text-zinc-300 mb-2" />
          <p className="text-sm text-zinc-500">No API keys yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {keys.map((k) => (
            <div key={k.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-white p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-900">{k.name}</p>
                <p className="text-xs text-zinc-400 font-mono">{k.prefix}</p>
              </div>
              <button onClick={() => handleRevoke(k.id)} className="text-zinc-300 hover:text-red-500 shrink-0 ml-3">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Webhooks Tab ──────────────────────────────────────────────────────────

const VALID_EVENTS = [
  { id: "order.created", label: "Order Created" },
  { id: "order.confirmed", label: "Order Confirmed" },
  { id: "order.shipped", label: "Order Shipped" },
  { id: "order.delivered", label: "Order Delivered" },
  { id: "order.cancelled", label: "Order Cancelled" },
  { id: "product.created", label: "Product Created" },
  { id: "product.updated", label: "Product Updated" },
];

function WebhooksTab() {
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["order.created"]);

  const fetchWebhooks = () => {
    authFetch("/developers/webhooks")
      .then((r: unknown) => setWebhooks((r as { webhooks: any[] }).webhooks ?? []))
      .catch(() => setWebhooks([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchWebhooks(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || !events.length) return;
    try {
      await authFetch("/developers/webhooks", {
        method: "POST", body: JSON.stringify({ url, events }),
      });
      setUrl(""); setEvents(["order.created"]); setShowNew(false);
      fetchWebhooks();
    } catch {}
  }

  async function handleToggle(hook: any) {
    try {
      await authFetch(`/developers/webhooks/${hook.id}`, {
        method: "PUT", body: JSON.stringify({ active: !hook.active }),
      });
      fetchWebhooks();
    } catch {}
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this webhook?")) return;
    try {
      await authFetch(`/developers/webhooks/${id}`, { method: "DELETE" });
      fetchWebhooks();
    } catch {}
  }

  function toggleEvent(e: string) {
    setEvents((prev) => prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-zinc-500">{webhooks.length} webhook{webhooks.length !== 1 ? "s" : ""}</p>
        <Button size="sm" className="gap-1.5 text-xs" onClick={() => setShowNew(!showNew)}>
          <Plus className="h-3.5 w-3.5" />
          New Webhook
        </Button>
      </div>

      {showNew && (
        <form onSubmit={handleCreate} className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
          <Input placeholder="https://example.com/webhook" value={url} onChange={(e) => setUrl(e.target.value)} required />
          <div>
            <p className="text-xs font-semibold text-zinc-500 mb-1.5">Events</p>
            <div className="flex flex-wrap gap-1.5">
              {VALID_EVENTS.map((ev) => (
                <button key={ev.id} type="button" onClick={() => toggleEvent(ev.id)}
                  className={`text-xs px-2.5 py-1 rounded-full border ${events.includes(ev.id) ? "bg-emerald-50 border-emerald-300 text-emerald-700" : "bg-zinc-50 border-zinc-200 text-zinc-500"}`}
                >
                  {ev.label}
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" size="sm">Create webhook</Button>
        </form>
      )}

      {loading ? (
        <div className="space-y-2">{[1].map(i => <div key={i} className="h-14 bg-zinc-100 rounded-xl animate-pulse" />)}</div>
      ) : webhooks.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Webhook className="h-8 w-8 text-zinc-300 mb-2" />
          <p className="text-sm text-zinc-500">No webhooks configured</p>
        </div>
      ) : (
        <div className="space-y-2">
          {webhooks.map((w) => (
            <div key={w.id} className="rounded-xl border border-zinc-100 bg-white p-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900 truncate">{w.url}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <button onClick={() => handleToggle(w)}
                    className={`text-xs px-2 py-0.5 rounded-full ${w.active ? "bg-emerald-50 text-emerald-600" : "bg-zinc-100 text-zinc-400"}`}
                  >
                    {w.active ? "Active" : "Paused"}
                  </button>
                  <button onClick={() => handleDelete(w.id)} className="text-zinc-300 hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {w.events?.map((e: string) => (
                  <span key={e} className="text-xs bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded">{e}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────

type Tab = "api-keys" | "webhooks";

export default function DevelopersPage() {
  const [tab, setTab] = useState<Tab>("api-keys");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-lg font-bold text-zinc-900">Developers</h1>
        <p className="text-sm text-zinc-500">API keys and webhook integrations</p>
      </div>

      <div className="flex gap-1 mb-6 p-1 bg-zinc-100 rounded-xl">
        <button
          onClick={() => setTab("api-keys")}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${tab === "api-keys" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500"}`}
        >
          <Key className="h-3.5 w-3.5" />
          API Keys
        </button>
        <button
          onClick={() => setTab("webhooks")}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${tab === "webhooks" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500"}`}
        >
          <Webhook className="h-3.5 w-3.5" />
          Webhooks
        </button>
      </div>

      {tab === "api-keys" ? <ApiKeysTab /> : <WebhooksTab />}
    </div>
  );
}
