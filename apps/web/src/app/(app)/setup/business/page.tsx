"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Store, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function BusinessPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [desc, setDesc] = useState("");

  useEffect(() => {
    if (user?.storeId) {
      authFetch("/stores/my").then((data: unknown) => {
        const store = data as Record<string, unknown>;
        if (store.name) setName(String(store.name));
        if (store.whatsapp_number) setWhatsapp(String(store.whatsapp_number));
        if (store.description) setDesc(String(store.description));
      }).catch(() => {});
    }
  }, [user?.storeId]);

  const mutation = useMutation({
    mutationFn: async () => {
      return authFetch("/stores/my", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          whatsappNumber: whatsapp.trim(),
        }),
      });
    },
    onSuccess: () => {
      router.push("/setup/done");
    },
  });

  const isValid = name.trim().length > 0;

  return (
    <div>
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
          onClick={() => router.push("/setup/done")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip, I&apos;ll do this later
        </button>
      </p>
    </div>
  );
}
