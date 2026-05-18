"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Megaphone, ArrowRight } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function MarketingPage() {
  const router = useRouter();
  const [metaPixel, setMetaPixel] = useState("");
  const [tiktokPixel, setTiktokPixel] = useState("");
  const [gaId, setGaId] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      return authFetch("/stores/my", {
        method: "PATCH",
        body: JSON.stringify({
          marketingSettings: {
            metaPixel: metaPixel.trim() || null,
            tiktokPixel: tiktokPixel.trim() || null,
            googleAnalyticsId: gaId.trim() || null,
          },
        }),
      });
    },
    onSuccess: () => {
      router.push("/setup/done");
    },
  });

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
          <Megaphone className="h-6 w-6 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Marketing Setup</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Connect your marketing tools (optional).
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Meta Pixel ID
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="1234567890"
            value={metaPixel}
            onChange={(e) => setMetaPixel(e.target.value)}
          />
          <p className="mt-1 text-xs text-zinc-400">
            Track conversions from Facebook &amp; Instagram ads.
          </p>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            TikTok Pixel ID
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="ABC123DEF"
            value={tiktokPixel}
            onChange={(e) => setTiktokPixel(e.target.value)}
          />
          <p className="mt-1 text-xs text-zinc-400">
            Track conversions from TikTok ads.
          </p>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Google Analytics ID
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="G-XXXXXXXXXX"
            value={gaId}
            onChange={(e) => setGaId(e.target.value)}
          />
          <p className="mt-1 text-xs text-zinc-400">
            Track site traffic and user behavior.
          </p>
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
          onClick={() => router.push("/setup/done")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip marketing setup
        </button>
      </p>
    </motion.div>
  );
}
