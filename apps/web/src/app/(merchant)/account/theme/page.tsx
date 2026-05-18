"use client";

import { useEffect, useState } from "react";
import { Save, Palette, Check, Undo2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/notifications/toast-system";
import { cn } from "@/lib/utils";

const FONTS = [
  { id: "", label: "Default", family: "inherit" },
  { id: "inter", label: "Inter", family: '"Inter", sans-serif' },
  { id: "poppins", label: "Poppins", family: '"Poppins", sans-serif' },
  { id: "playfair", label: "Playfair Display", family: '"Playfair Display", serif' },
  { id: "dm-sans", label: "DM Sans", family: '"DM Sans", sans-serif' },
  { id: "jakarta", label: "Plus Jakarta Sans", family: '"Plus Jakarta Sans", sans-serif' },
  { id: "space-grotesk", label: "Space Grotesk", family: '"Space Grotesk", sans-serif' },
];

const PRESET_SWATCHES = [
  { primary: "#18181b", accent: "#10b981", label: "Minimal" },
  { primary: "#f97316", accent: "#fb923c", label: "Bold" },
  { primary: "#be123c", accent: "#e11d48", label: "Elegant" },
  { primary: "#0ea5e9", accent: "#34d399", label: "Fresh" },
  { primary: "#7c3aed", accent: "#a78bfa", label: "Dark" },
  { primary: "#d97706", accent: "#fbbf24", label: "Warm" },
  { primary: "#1e40af", accent: "#3b82f6", label: "Classic" },
  { primary: "#166534", accent: "#22c55e", label: "Nature" },
];

const DEFAULT_FONT_LINK = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap";

export default function ThemePage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();

  const [primary, setPrimary] = useState("#18181b");
  const [accent, setAccent] = useState("#10b981");
  const [font, setFont] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) return;
    authFetch("/stores/my")
      .then((data: unknown) => {
        const store = data as Record<string, unknown>;
        const tc = store.themeColors as Record<string, string> | null;
        if (tc?.primary) setPrimary(tc.primary);
        if (tc?.accent) setAccent(tc.accent);
        if (tc?.font) setFont(tc.font);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  useEffect(() => {
    if (!fontsLoaded) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = DEFAULT_FONT_LINK;
      link.onload = () => setFontsLoaded(true);
      document.head.appendChild(link);
      return;
    }
  }, [fontsLoaded]);

  async function handleSave() {
    setSaving(true);
    try {
      await authFetch("/stores/my/theme", {
        method: "PUT",
        body: JSON.stringify({
          theme: "custom",
          themeColors: { primary, accent, font },
        }),
      });
      toast.success("Theme saved!");
    } catch {
      toast.error("Failed to save theme");
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setPrimary("#18181b");
    setAccent("#10b981");
    setFont("");
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="h-64 bg-zinc-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  const selectedFont = FONTS.find((f) => f.id === font);

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Theme</h1>
          <p className="text-xs text-zinc-500">Customize your store&apos;s look and feel</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <Undo2 className="h-4 w-4 mr-1" />
            Reset
          </Button>
          <Button size="sm" onClick={handleSave} loading={saving}>
            <Save className="h-4 w-4 mr-1" />
            Save
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Color pickers */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Palette className="h-4 w-4" />
                Colors
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">Primary Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={primary}
                    onChange={(e) => setPrimary(e.target.value)}
                    className="h-10 w-10 rounded-lg border border-zinc-200 cursor-pointer bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={primary}
                    onChange={(e) => setPrimary(e.target.value)}
                    className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm text-zinc-900 font-mono"
                    placeholder="#000000"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">Accent Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    className="h-10 w-10 rounded-lg border border-zinc-200 cursor-pointer bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    className="flex-1 h-9 rounded-lg border border-zinc-200 px-3 text-sm text-zinc-900 font-mono"
                    placeholder="#000000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-2">Presets</label>
                <div className="grid grid-cols-4 gap-2">
                  {PRESET_SWATCHES.map((s) => (
                    <button
                      key={s.label}
                      onClick={() => { setPrimary(s.primary); setAccent(s.accent); }}
                      className={cn(
                        "relative flex items-center gap-1.5 p-2 rounded-lg border transition-all",
                        primary === s.primary && accent === s.accent
                          ? "border-zinc-900 ring-1 ring-zinc-900"
                          : "border-zinc-200 hover:border-zinc-300"
                      )}
                    >
                      <div className="flex -space-x-1">
                        <div className="h-4 w-4 rounded-full border border-white" style={{ background: s.primary }} />
                        <div className="h-4 w-4 rounded-full border border-white" style={{ background: s.accent }} />
                      </div>
                      <span className="text-[10px] text-zinc-500 truncate">{s.label}</span>
                      {primary === s.primary && accent === s.accent && (
                        <Check className="h-2.5 w-2.5 text-zinc-900 absolute top-0.5 right-0.5" strokeWidth={3} />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Font</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {FONTS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFont(f.id)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm transition-all text-left",
                      font === f.id
                        ? "border-zinc-900 bg-zinc-50"
                        : "border-zinc-200 hover:border-zinc-300"
                    )}
                    style={{ fontFamily: f.family }}
                  >
                    {font === f.id && <Check className="h-3.5 w-3.5 text-zinc-900 shrink-0" strokeWidth={3} />}
                    <span className={cn(font !== f.id && "ml-5")}>{f.label}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="rounded-xl border overflow-hidden"
                style={{
                  fontFamily: selectedFont?.family || undefined,
                }}
              >
                {/* Header */}
                <div className="px-4 py-3" style={{ background: primary }}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">My Store</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-white/70">Shop</span>
                      <span className="text-xs text-white/70">Cart</span>
                    </div>
                  </div>
                </div>

                {/* Hero */}
                <div className="px-4 py-8 text-center" style={{ background: `${primary}08` }}>
                  <h2 className="text-xl font-bold text-zinc-900">Welcome to our store</h2>
                  <p className="text-sm text-zinc-500 mt-1">Discover amazing products</p>
                  <button
                    className="mt-3 px-5 py-2 rounded-lg text-white text-sm font-medium"
                    style={{ background: accent }}
                  >
                    Shop Now
                  </button>
                </div>

                {/* Product card */}
                <div className="p-4">
                  <div className="flex gap-3">
                    <div className="h-16 w-16 rounded-lg shrink-0" style={{ background: `${accent}20` }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-900">Premium Product</p>
                      <p className="text-lg font-bold mt-0.5" style={{ color: primary }}>
                        $49.99
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full text-white font-medium" style={{ background: accent }}>
                          Sale
                        </span>
                        <span className="text-[10px] text-zinc-400">Free shipping</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-4 py-3 text-center border-t border-zinc-100" style={{ background: `${primary}05` }}>
                  <span className="text-[10px] text-zinc-400">© 2026 My Store. All rights reserved.</span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-[11px] text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <div className="h-3 w-3 rounded" style={{ background: primary }} />
                  Primary
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="h-3 w-3 rounded" style={{ background: accent }} />
                  Accent
                </div>
                {selectedFont?.label && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs" style={{ fontFamily: selectedFont.family }}>Aa</span>
                    {selectedFont.label}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
