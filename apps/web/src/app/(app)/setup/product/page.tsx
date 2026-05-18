"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Package, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProductPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        name: name.trim(),
        price: Number.parseFloat(price) || 0,
        stock: Number.parseInt(stock) || 0,
        storeId: user?.storeId,
      };
      if (salePrice) body.sale_price = Number.parseFloat(salePrice);
      if (imageUrl.trim()) body.images = [imageUrl.trim()];
      return authFetch("/products", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      router.push("/setup/shipping");
    },
  });

  const isValid = name.trim().length > 0 && Number.parseFloat(price) > 0;

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
          <Package className="h-6 w-6 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Add your first product</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Get started with your first listing.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Product name <span className="text-red-400">*</span>
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="e.g. Premium Cotton T-Shirt"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Price <span className="text-red-400">*</span>
            </label>
            <Input
              className="mt-1 h-12 rounded-xl"
              type="number"
              min={0}
              step="0.01"
              placeholder="1999"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Sale price
            </label>
            <Input
              className="mt-1 h-12 rounded-xl"
              type="number"
              min={0}
              step="0.01"
              placeholder="1499"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Stock quantity
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            type="number"
            min={0}
            placeholder="100"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Image URL
          </label>
          <Input
            className="mt-1 h-12 rounded-xl"
            placeholder="https://example.com/product.jpg"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
          <p className="mt-1 text-xs text-zinc-400">
            You can add more images later.
          </p>
        </div>

        {imageUrl && (
          <div className="flex justify-center">
            <img
              src={imageUrl}
              alt="Preview"
              className="h-32 w-32 rounded-xl border border-zinc-200 object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22 fill=%22%23e4e4e7%22%3E%3Crect width=%22100%22 height=%22100%22/%3E%3C/svg%3E";
              }}
            />
          </div>
        )}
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
          onClick={() => router.push("/setup/shipping")}
          className="text-xs text-zinc-400 hover:text-zinc-600 underline"
        >
          Skip for now
        </button>
      </p>
    </motion.div>
  );
}
