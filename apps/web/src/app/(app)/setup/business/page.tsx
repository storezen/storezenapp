"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Store, ArrowRight, Globe } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const BUSINESS_TYPES = [
  { value: "retail", label: "Retail" },
  { value: "fashion", label: "Fashion & Apparel" },
  { value: "electronics", label: "Electronics" },
  { value: "food", label: "Food & Beverage" },
  { value: "beauty", label: "Health & Beauty" },
  { value: "home", label: "Home & Living" },
  { value: "books", label: "Books & Stationery" },
  { value: "sports", label: "Sports & Outdoors" },
  { value: "other", label: "Other" },
];

const CURRENCIES = [
  { value: "PKR", label: "PKR (₨)" },
  { value: "USD", label: "USD ($)" },
  { value: "INR", label: "INR (₹)" },
  { value: "GBP", label: "GBP (£)" },
  { value: "AED", label: "AED (د.إ)" },
];

const COUNTRIES = [
  { value: "Pakistan", label: "Pakistan" },
  { value: "India", label: "India" },
  { value: "UAE", label: "United Arab Emirates" },
  { value: "USA", label: "United States" },
  { value: "UK", label: "United Kingdom" },
];

function toSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function BusinessPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [desc, setDesc] = useState("");
  const [businessType, setBusinessType] = useState("retail");
  const [country, setCountry] = useState("Pakistan");
  const [currency, setCurrency] = useState("PKR");

  useEffect(() => {
    if (user?.storeId) {
      authFetch("/stores/my")
        .then((data: unknown) => {
          const store = data as Record<string, unknown>;
          if (store.name) {
            setName(String(store.name));
            setSlug(toSlug(String(store.name)));
          }
          if (store.slug) setSlug(String(store.slug));
          if (store.whatsapp_number) setWhatsapp(String(store.whatsapp_number));
          if (store.description) setDesc(String(store.description));
          if (store.business_type) setBusinessType(String(store.business_type));
          if (store.country) setCountry(String(store.country));
          if (store.currency) setCurrency(String(store.currency));
        })
        .catch(() => {});
    }
  }, [user?.storeId]);

  useEffect(() => {
    if (name.trim()) setSlug(toSlug(name.trim()));
  }, [name]);

  const mutation = useMutation({
    mutationFn: async () => {
      return authFetch("/stores/my", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          slug: slug || toSlug(name.trim()),
          whatsappNumber: whatsapp.trim(),
          description: desc.trim(),
          businessType,
          country,
          currency,
        }),
      });
    },
    onSuccess: () => {
      router.push("/setup/theme");
    },
  });

  const isValid = name.trim().length > 0;

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
          <Store className="h-6 w-6 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Tell us about your business</h1>
        <p className="mt-1 text-sm text-zinc-500">
          This info appears on your storefront.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Store name <span className="text-red-400">*</span>
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="My Store"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Store URL
          </label>
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm">
            <Globe className="h-4 w-4 shrink-0 text-zinc-400" />
            <span className="truncate text-zinc-500">
              {typeof window !== "undefined" ? window.location.origin : ""}/
            </span>
            <span className="font-medium text-zinc-900">
              {slug || "your-store"}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Auto-generated from your store name.
          </p>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            WhatsApp number
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="923001234567"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
          />
          <p className="mt-1 text-xs text-zinc-400">
            Customers will message you on this number.
          </p>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Business type
          </label>
          <select
            className="mt-1 flex h-12 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm shadow-sm transition-colors focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
          >
            {BUSINESS_TYPES.map((bt) => (
              <option key={bt.value} value={bt.value}>
                {bt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Country
            </label>
            <select
              className="mt-1 flex h-12 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm shadow-sm transition-colors focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            >
              {COUNTRIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Currency
            </label>
            <select
              className="mt-1 flex h-12 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm shadow-sm transition-colors focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Description
          </label>
          <Textarea
            className="mt-1 rounded-xl"
            placeholder="What do you sell?"
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>
      </div>

      <Button
        className="mt-6 h-12 w-full gap-2 rounded-xl text-[15px] font-bold shadow-lg shadow-zinc-900/10"
        onClick={() => mutation.mutate()}
        disabled={!isValid}
        loading={mutation.isPending}
      >
        Continue
        <ArrowRight className="h-4 w-4" />
      </Button>

      <p className="mt-3 text-center">
        <button
          onClick={() => router.push("/setup/theme")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip, I&apos;ll do this later
        </button>
      </p>
    </motion.div>
  );
}
