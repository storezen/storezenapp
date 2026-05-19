"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Tag, Gift, ShoppingCart, ArrowRight, Package } from "lucide-react";
import { listPublicBundles, type PublicBundle } from "@/services/catalog.service";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";

const STORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || "demo";

export default function DealsPage() {
  const [bundles, setBundles] = useState<PublicBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();

  useEffect(() => {
    listPublicBundles(STORE_SLUG)
      .then(setBundles)
      .catch(() => setBundles([]))
      .finally(() => setLoading(false));
  }, []);

  function calculateBundlePrice(bundle: PublicBundle) {
    let totalOriginal = 0;
    let totalSale = 0;

    for (const item of bundle.items) {
      const price = item.salePrice ?? item.price;
      totalOriginal += item.price * item.quantity;
      totalSale += price * item.quantity;
    }

    let discount = 0;
    if (bundle.discountType === "percentage") {
      discount = totalSale * (bundle.discountValue / 100);
    } else {
      discount = bundle.discountValue;
    }

    return {
      original: totalOriginal,
      final: totalSale - discount,
      saved: discount,
    };
  }

  function handleAddBundleToCart(bundle: PublicBundle) {
    for (const item of bundle.items) {
      addItem({
        product_id: item.productId,
        name: item.name,
        price: item.salePrice ?? item.price,
        qty: item.quantity,
        image: item.images?.[0] ?? "",
      });
    }
  }

  if (loading) {
    return (
      <div className="shop-container py-8">
        <div className="space-y-6">
          <div className="h-20 animate-pulse rounded-2xl bg-zinc-100" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-zinc-100" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="shop-container py-6 pt-6 md:pt-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/25">
            <Gift className="h-6 w-6" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Deals & Bundles</h1>
            <p className="text-sm text-zinc-500">
              {bundles.length} active {bundles.length === 1 ? "bundle" : "bundles"} available
            </p>
          </div>
        </div>

        {bundles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100">
              <Package className="h-8 w-8 text-zinc-400" />
            </div>
            <h2 className="text-lg font-semibold text-zinc-900">No active deals right now</h2>
            <p className="mt-1 text-sm text-zinc-500">Check back later for new bundles and offers</p>
            <Button asChild className="mt-6">
              <Link href="/products">
                Browse Products
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.map((bundle, index) => {
              const pricing = calculateBundlePrice(bundle);
              const hasDiscount = pricing.saved > 0;

              return (
                <motion.div
                  key={bundle.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-shadow hover:shadow-lg"
                >
                  {/* Discount Badge */}
                  {hasDiscount && (
                    <div className="absolute left-4 top-4 z-10 flex items-center gap-1 rounded-full bg-rose-500 px-3 py-1.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/25">
                      <Tag className="h-3.5 w-3.5" />
                      Save {formatCurrency(pricing.saved)}
                    </div>
                  )}

                  {/* Bundle Items Preview */}
                  <div className="relative h-48 bg-gradient-to-br from-zinc-50 to-zinc-100">
                    <div className="flex h-full items-center justify-center gap-2 p-4">
                      {bundle.items.slice(0, 3).map((item, i) => (
                        <div
                          key={item.id}
                          className="relative h-32 w-24 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm"
                        >
                          {item.images?.[0] ? (
                            <Image
                              src={item.images[0]}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center bg-zinc-100">
                              <Package className="h-8 w-8 text-zinc-300" />
                            </div>
                          )}
                          {item.quantity > 1 && (
                            <div className="absolute bottom-1 right-1 rounded-full bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-white">
                              x{item.quantity}
                            </div>
                          )}
                        </div>
                      ))}
                      {bundle.items.length > 3 && (
                        <div className="flex h-32 w-24 items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 text-sm font-medium text-zinc-400">
                          +{bundle.items.length - 3}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bundle Info */}
                  <div className="p-5">
                    <h3 className="mb-1 text-lg font-semibold text-zinc-900 line-clamp-1">{bundle.name}</h3>
                    {bundle.description && (
                      <p className="mb-3 text-sm text-zinc-500 line-clamp-2">{bundle.description}</p>
                    )}

                    {/* Items count */}
                    <p className="mb-4 text-xs text-zinc-400">
                      {bundle.items.length} {bundle.items.length === 1 ? "item" : "items"} included
                    </p>

                    {/* Pricing */}
                    <div className="mb-4 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-zinc-900">{formatCurrency(pricing.final)}</span>
                      {hasDiscount && (
                        <span className="text-sm text-zinc-400 line-through">{formatCurrency(pricing.original)}</span>
                      )}
                    </div>

                    {/* Add to Cart */}
                    <Button
                      onClick={() => handleAddBundleToCart(bundle)}
                      className="w-full gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Add Bundle to Cart
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}