"use client";

import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import type { Product } from "@/types";
import { ProductCard } from "@/components/ProductCard";

const STORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || "demo";

export function FrequentlyBoughtTogether({ currentProductId }: { currentProductId: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/store/products/recommendations?productId=${currentProductId}&limit=4`, {
      headers: { "x-store-slug": STORE_SLUG },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.products) setProducts(data.products.slice(0, 4));
      })
      .catch(() => { if (!cancelled) setError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [currentProductId]);

  if (loading || error || products.length === 0) return null;

  return (
    <div className="shop-container space-y-4">
      <div className="flex items-center gap-2">
        <Package className="h-4 w-4 text-zinc-600" strokeWidth={2} />
        <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">Frequently Bought Together</h2>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
