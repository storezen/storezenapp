"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  Share2,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

const NEXT_STEPS = [
  { label: "Add more products with images and prices", done: false },
  { label: "Customize your homepage layout", done: false },
  { label: "Set up payment methods", done: false },
  { label: "Share your store link with customers", done: false },
];

export default function DonePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [storeUrl, setStoreUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const slug = user?.storeSlug || "demo";
    setStoreUrl(`${origin}/${slug}`);
    localStorage.setItem("onboarding_completed", "true");
  }, [user?.storeSlug]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(storeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
      className="text-center"
    >
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
      </div>

      <h1 className="text-2xl font-bold text-zinc-900">You&apos;re all set!</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Your store is ready to start selling.
      </p>

      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
        <p className="text-xs font-medium text-zinc-500">Your store link</p>
        <a
          href={storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 block truncate text-lg font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
        >
          {storeUrl}
        </a>
        <button
          onClick={copyLink}
          className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy link
            </>
          )}
        </button>
      </div>

      <div className="mt-6 space-y-3">
        <Button
          className="h-12 w-full gap-2 rounded-xl text-[15px] font-bold shadow-lg shadow-zinc-900/10"
          onClick={() => router.push("/account/products/new")}
        >
          <LayoutDashboard className="h-4 w-4" />
          Add your first product
        </Button>
        <Button
          variant="outline"
          className="h-12 w-full gap-2 rounded-xl text-[15px]"
          onClick={() => router.push(storeUrl)}
        >
          <ExternalLink className="h-4 w-4" />
          View your store
        </Button>
        <Button
          variant="ghost"
          className="h-12 w-full gap-2 rounded-xl text-sm text-zinc-500"
          onClick={() => router.push("/account")}
        >
          Go to dashboard
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-8 rounded-lg bg-emerald-50 p-4 text-left">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
          <Share2 className="h-4 w-4" />
          Next steps
        </div>
        <ul className="mt-2 space-y-1.5">
          {NEXT_STEPS.map((step, i) => (
            <li
              key={i}
              className="flex items-center gap-2 text-xs text-emerald-700"
            >
              <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-emerald-400">
                <span className="text-[10px] font-bold text-emerald-600">
                  {i + 1}
                </span>
              </div>
              {step.label}
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}
