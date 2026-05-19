"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Palette, ArrowRight, Image, Check } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const HERO_STYLES = [
  { id: "minimal", label: "Minimal", desc: "Clean text hero" },
  { id: "slider", label: "Slider", desc: "Auto-rotating slides" },
  { id: "split", label: "Split", desc: "Image + text side by side" },
  { id: "fullwidth", label: "Full Width", desc: "Full-screen banner" },
];

const PRESET_COLORS = [
  { primary: "#10b981", accent: "#34d399", label: "Emerald" },
  { primary: "#3b82f6", accent: "#60a5fa", label: "Blue" },
  { primary: "#f59e0b", accent: "#fbbf24", label: "Amber" },
  { primary: "#ef4444", accent: "#f87171", label: "Red" },
  { primary: "#8b5cf6", accent: "#a78bfa", label: "Violet" },
  { primary: "#ec4899", accent: "#f472b6", label: "Pink" },
  { primary: "#06b6d4", accent: "#22d3ee", label: "Cyan" },
  { primary: "#18181b", accent: "#52525b", label: "Zinc" },
];

export default function BrandingPage() {
  const router = useRouter();
  const [primaryColor, setPrimaryColor] = useState("#10b981");
  const [accentColor, setAccentColor] = useState("#34d399");
  const [heroStyle, setHeroStyle] = useState("minimal");
  const [logoPreview, setLogoPreview] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      return authFetch("/stores/my/theme", {
        method: "PUT",
        body: JSON.stringify({
          theme: "custom",
          themeColors: { primary: primaryColor, accent: accentColor },
          heroStyle,
          logo: logoPreview || null,
        }),
      });
    },
    onSuccess: () => {
      router.push("/setup/product");
    },
  });

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
          <Palette className="h-6 w-6 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Store Branding</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Customize your store&apos;s look and feel.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Logo</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Enter a logo URL or upload one later.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt=""
                className="h-12 w-12 rounded-lg object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image className="h-5 w-5 text-zinc-300" />
            )}
          </div>
          <Input
            className="h-10 rounded-xl text-sm"
            placeholder="https://example.com/logo.png"
            value={logoPreview}
            onChange={(e) => setLogoPreview(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Brand Colors</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Choose your primary and accent colors.
        </p>

        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-4">
          {PRESET_COLORS.map((c) => {
            const isSelected = primaryColor === c.primary;
            return (
              <button
                key={c.label}
                onClick={() => {
                  setPrimaryColor(c.primary);
                  setAccentColor(c.accent);
                }}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition-all",
                  isSelected
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-zinc-200 hover:border-zinc-300",
                )}
              >
                <div className="flex gap-1">
                  <div
                    className="h-5 w-5 rounded-full"
                    style={{ backgroundColor: c.primary }}
                  />
                  <div
                    className="h-5 w-5 rounded-full"
                    style={{ backgroundColor: c.accent }}
                  />
                </div>
                <span className="text-[11px] font-medium text-zinc-600">
                  {c.label}
                </span>
                {isSelected && (
                  <Check className="h-3 w-3 text-emerald-600" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Primary
            </label>
            <div className="mt-1 flex items-center gap-2">
              <div
                className="h-9 w-9 shrink-0 rounded-lg border border-zinc-200"
                style={{ backgroundColor: primaryColor }}
              />
              <Input
                className="h-10 rounded-xl font-mono text-xs"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Accent
            </label>
            <div className="mt-1 flex items-center gap-2">
              <div
                className="h-9 w-9 shrink-0 rounded-lg border border-zinc-200"
                style={{ backgroundColor: accentColor }}
              />
              <Input
                className="h-10 rounded-xl font-mono text-xs"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Hero Section Style</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Choose how your homepage hero looks.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {HERO_STYLES.map((h) => {
            const isSelected = heroStyle === h.id;
            return (
              <button
                key={h.id}
                onClick={() => setHeroStyle(h.id)}
                className={cn(
                  "rounded-xl border-2 p-3 text-left transition-all",
                  isSelected
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-zinc-200 hover:border-zinc-300",
                )}
              >
                <p className="text-sm font-semibold text-zinc-900">{h.label}</p>
                <p className="text-xs text-zinc-500">{h.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        className="mt-6 h-12 w-full gap-2 rounded-xl text-[15px] font-bold shadow-lg shadow-zinc-900/10"
        onClick={() => mutation.mutate()}
        loading={mutation.isPending}
      >
        Continue
        <ArrowRight className="h-4 w-4" />
      </Button>

      <p className="mt-3 text-center">
        <button
          onClick={() => router.push("/setup/product")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip branding setup
        </button>
      </p>
    </motion.div>
  );
}
