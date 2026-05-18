"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Check, ArrowRight, Sparkles } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const THEMES = [
  { id: "minimal", label: "Minimal", desc: "Clean & modern", color: "bg-zinc-900", accent: "bg-emerald-500" },
  { id: "bold", label: "Bold", desc: "Vibrant & energetic", color: "bg-orange-500", accent: "bg-orange-400" },
  { id: "elegant", label: "Elegant", desc: "Sophisticated & premium", color: "bg-rose-700", accent: "bg-rose-500" },
  { id: "fresh", label: "Fresh", desc: "Bright & playful", color: "bg-sky-500", accent: "bg-emerald-400" },
  { id: "dark", label: "Dark", desc: "Bold & dramatic", color: "bg-violet-600", accent: "bg-violet-400" },
  { id: "warm", label: "Warm", desc: "Cozy & inviting", color: "bg-amber-600", accent: "bg-amber-400" },
];

const THEME_COLORS: Record<string, { primary: string; accent: string }> = {
  minimal: { primary: "#18181b", accent: "#10b981" },
  bold: { primary: "#f97316", accent: "#fb923c" },
  elegant: { primary: "#be123c", accent: "#e11d48" },
  fresh: { primary: "#0ea5e9", accent: "#34d399" },
  dark: { primary: "#7c3aed", accent: "#a78bfa" },
  warm: { primary: "#d97706", accent: "#fbbf24" },
};

export default function ThemePage() {
  const router = useRouter();
  const [selected, setSelected] = useState("minimal");

  const mutation = useMutation({
    mutationFn: async (themeId: string) => {
      return authFetch("/stores/my/theme", {
        method: "PUT",
        body: JSON.stringify({
          theme: themeId,
          themeColors: THEME_COLORS[themeId] || THEME_COLORS.minimal,
        }),
      });
    },
    onSuccess: () => {
      router.push("/setup/branding");
    },
  });

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
          <Sparkles className="h-6 w-6 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Choose your theme</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Pick a look that fits your brand. You can change it later.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {THEMES.map((t) => {
          const isSelected = selected === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSelected(t.id)}
              className={cn(
                "group relative rounded-xl border-2 p-4 text-left transition-all",
                isSelected
                  ? "border-emerald-500 bg-emerald-50 shadow-sm"
                  : "border-zinc-200 bg-white hover:border-zinc-300",
              )}
            >
              {isSelected && (
                <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500">
                  <Check className="h-3 w-3 text-white" strokeWidth={3} />
                </div>
              )}
              <div className="mb-3 flex gap-1.5">
                <div className={cn("h-6 w-6 rounded-full", t.color)} />
                <div className={cn("h-6 w-6 rounded-full", t.accent)} />
              </div>
              <p className="text-sm font-semibold text-zinc-900">{t.label}</p>
              <p className="text-xs text-zinc-500">{t.desc}</p>
            </button>
          );
        })}
      </div>

      <Button
        className="mt-6 h-12 w-full gap-2 rounded-xl text-[15px] font-bold shadow-lg shadow-zinc-900/10"
        onClick={() => mutation.mutate(selected)}
        loading={mutation.isPending}
      >
        Continue
        <ArrowRight className="h-4 w-4" />
      </Button>

      <p className="mt-3 text-center">
        <button
          onClick={() => router.push("/setup/branding")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip theme selection
        </button>
      </p>
    </motion.div>
  );
}
