"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, GripVertical, Truck, Save, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface Courier {
  id: string;
  name: string;
  enabled: boolean;
  deliveryFee: number;
  deliveryTime: string;
  trackingUrl: string;
  apiKey: string;
  isBuiltIn: boolean;
}

export default function ShippingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [loaded, setLoaded] = useState(false);

  const [newName, setNewName] = useState("");
  const [newFee, setNewFee] = useState("0");
  const [newTime, setNewTime] = useState("3-5 days");
  const [newTrackingUrl, setNewTrackingUrl] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user?.storeId || loaded) return;
    authFetch("/stores/my")
      .then((data: unknown) => {
        const store = data as Record<string, unknown>;
        const ds = store.deliverySettings as { couriers?: Courier[] } | null;
        const existingCouriers = ds?.couriers ?? [];
        const builtIns: Courier[] = [
          { id: "manual", name: "Manual delivery", enabled: true, deliveryFee: 200, deliveryTime: "3-5 days", trackingUrl: "", apiKey: "", isBuiltIn: true },
          { id: "postex", name: "PostEx", enabled: false, deliveryFee: 250, deliveryTime: "2-3 days", trackingUrl: "https://postex.pk/track/{tracking}", apiKey: "", isBuiltIn: true },
          { id: "leopards", name: "Leopards Courier", enabled: false, deliveryFee: 200, deliveryTime: "3-5 days", trackingUrl: "https://leopardscourier.com/track/{tracking}", apiKey: "", isBuiltIn: true },
          { id: "tcs", name: "TCS", enabled: false, deliveryFee: 300, deliveryTime: "2-4 days", trackingUrl: "https://tcspakistan.com.pk/track/{tracking}", apiKey: "", isBuiltIn: true },
        ];
        const merged = builtIns.map((b) => {
          const existing = existingCouriers.find((c: Courier) => c.id === b.id);
          return existing ? { ...b, ...existing } : b;
        });
        const customs = existingCouriers.filter((c: Courier) => !builtIns.find((b) => b.id === c.id));
        setCouriers([...merged, ...customs]);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [user, loaded]);

  function toggleCourier(id: string) {
    setCouriers((prev) => prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)));
  }

  function updateCourier(id: string, field: keyof Courier, value: string | number | boolean) {
    setCouriers((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  }

  function removeCourier(id: string) {
    setCouriers((prev) => prev.filter((c) => c.id !== id));
  }

  function addCustomCourier() {
    if (!newName.trim()) return;
    const id = newName.toLowerCase().replace(/\s+/g, "-");
    setCouriers((prev) => [
      ...prev,
      { id, name: newName.trim(), enabled: true, deliveryFee: Number(newFee) || 0, deliveryTime: newTime, trackingUrl: newTrackingUrl, apiKey: "", isBuiltIn: false },
    ]);
    setNewName("");
    setNewFee("0");
    setNewTime("3-5 days");
    setNewTrackingUrl("");
    setShowAddForm(false);
  }

  async function handleSave() {
    setSaving(true);
    setMsg("");
    try {
      await authFetch("/stores/my", {
        method: "PATCH",
        body: JSON.stringify({
          deliverySettings: { couriers },
        }),
      });
      setMsg("Shipping settings saved!");
      setTimeout(() => setMsg(""), 3000);
    } catch {
      setMsg("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Shipping &amp; Courier</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage your delivery partners</p>
        </div>
        <Button onClick={handleSave} loading={saving} className="gap-2">
          <Save className="h-4 w-4" />
          Save Changes
        </Button>
      </div>

      {msg && (
        <div className={cn("rounded-xl border p-3 text-sm", msg.includes("saved") ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600")}>
          {msg}
        </div>
      )}

      <div className="space-y-3">
        {couriers.map((c) => (
          <div key={c.id} className={cn("rounded-xl border bg-white p-4 transition-all", c.enabled ? "border-zinc-200" : "border-zinc-100 opacity-60")}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100">
                  <Truck className="h-5 w-5 text-zinc-500" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-zinc-900">{c.name}</p>
                    {c.isBuiltIn && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500">Built-in</span>}
                  </div>
                  {c.enabled && (
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Rs. {c.deliveryFee} &middot; {c.deliveryTime}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!c.isBuiltIn && (
                  <button onClick={() => removeCourier(c.id)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => toggleCourier(c.id)}
                  className={cn("relative inline-flex h-6 w-10 items-center rounded-full transition-colors", c.enabled ? "bg-emerald-500" : "bg-zinc-300")}
                >
                  <span className={cn("inline-block h-4 w-4 transform rounded-full bg-white transition-transform", c.enabled ? "translate-x-5" : "translate-x-1")} />
                </button>
              </div>
            </div>

            {c.enabled && (
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-zinc-100 pt-4">
                <div>
                  <label className="text-xs font-medium text-zinc-500">Delivery Fee (Rs.)</label>
                  <Input type="number" min={0} value={c.deliveryFee} onChange={(e) => updateCourier(c.id, "deliveryFee", Number(e.target.value))} className="mt-1 h-9" />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-500">Delivery Time</label>
                  <Input value={c.deliveryTime} onChange={(e) => updateCourier(c.id, "deliveryTime", e.target.value)} className="mt-1 h-9" placeholder="3-5 days" />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-500">Tracking URL</label>
                  <Input value={c.trackingUrl} onChange={(e) => updateCourier(c.id, "trackingUrl", e.target.value)} className="mt-1 h-9" placeholder="https://..." />
                </div>
                {(c.id === "postex" || c.id === "leopards" || c.id === "tcs") && (
                  <div className="col-span-3">
                    <label className="text-xs font-medium text-zinc-500">API Key (optional)</label>
                    <Input type="password" value={c.apiKey} onChange={(e) => updateCourier(c.id, "apiKey", e.target.value)} className="mt-1 h-9" placeholder="Enter API key for integrated tracking" />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {showAddForm ? (
        <div className="rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 p-4">
          <p className="mb-3 text-sm font-semibold text-zinc-700">Add custom courier</p>
          <div className="space-y-3">
            <Input placeholder="Courier name (e.g. Call Courier)" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" placeholder="Delivery fee" value={newFee} onChange={(e) => setNewFee(e.target.value)} />
              <Input placeholder="Delivery time" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
            </div>
            <Input placeholder="Tracking URL (use {tracking} as placeholder)" value={newTrackingUrl} onChange={(e) => setNewTrackingUrl(e.target.value)} />
            <div className="flex gap-2">
              <Button onClick={addCustomCourier} size="sm" className="gap-1">
                <Plus className="h-3 w-3" />
                Add
              </Button>
              <Button onClick={() => setShowAddForm(false)} variant="outline" size="sm">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowAddForm(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-200 py-3 text-sm font-medium text-zinc-400 hover:border-zinc-300 hover:text-zinc-600 transition-all">
          <Plus className="h-4 w-4" />
          Add custom courier
        </button>
      )}
    </div>
  );
}
