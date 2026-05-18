"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Truck, ArrowRight, Clock } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const COURIERS = [
  {
    id: "postex",
    label: "PostEx",
    desc: "Nationwide express delivery",
    badge: "Coming soon",
    disabled: true,
  },
  {
    id: "leopards",
    label: "Leopards Courier",
    desc: "Reliable pan-Pakistan service",
    badge: "Coming soon",
    disabled: true,
  },
  {
    id: "manual",
    label: "Manual delivery",
    desc: "You handle delivery yourself",
    badge: null,
    disabled: false,
  },
];

export default function ShippingPage() {
  const router = useRouter();
  const [method, setMethod] = useState("manual");
  const [deliveryFee, setDeliveryFee] = useState("200");

  const mutation = useMutation({
    mutationFn: async () => {
      return authFetch("/stores/my", {
        method: "PATCH",
        body: JSON.stringify({
          deliverySettings: {
            method,
            fee: Number.parseFloat(deliveryFee) || 0,
          },
        }),
      });
    },
    onSuccess: () => {
      router.push("/setup/marketing");
    },
  });

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
          <Truck className="h-6 w-6 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Shipping Setup</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Choose how you&apos;ll deliver orders.
        </p>
      </div>

      <div className="space-y-3">
        {COURIERS.map((c) => {
          const isSelected = method === c.id;
          return (
            <button
              key={c.id}
              onClick={() => !c.disabled && setMethod(c.id)}
              disabled={c.disabled}
              className={cn(
                "relative w-full rounded-xl border-2 p-4 text-left transition-all",
                isSelected && !c.disabled
                  ? "border-emerald-500 bg-emerald-50 shadow-sm"
                  : "border-zinc-200 bg-white hover:border-zinc-300",
                c.disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-zinc-900">
                      {c.label}
                    </p>
                    {c.badge && (
                      <span className="flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                        <Clock className="h-3 w-3" />
                        {c.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">{c.desc}</p>
                </div>
                <div
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                    isSelected && !c.disabled
                      ? "border-emerald-500 bg-emerald-500"
                      : "border-zinc-300",
                  )}
                >
                  {isSelected && !c.disabled && (
                    <div className="h-2 w-2 rounded-full bg-white" />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {method === "manual" && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-4"
        >
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Delivery fee
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            type="number"
            min={0}
            placeholder="200"
            value={deliveryFee}
            onChange={(e) => setDeliveryFee(e.target.value)}
          />
          <p className="mt-1 text-xs text-zinc-400">
            Charged to customers per order.
          </p>
        </motion.div>
      )}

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
          onClick={() => router.push("/setup/marketing")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip shipping setup
        </button>
      </p>
    </motion.div>
  );
}
