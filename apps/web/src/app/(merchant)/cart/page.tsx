"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Trash2, ShoppingBag, ArrowRight, Tag, Hash, AlertCircle, Percent, X, ShieldCheck, RotateCcw, Truck } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { CartItem } from "@/components/CartItem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, cn } from "@/lib/utils";
import { DELIVERY_FEE, FREE_SHIPPING_MIN_SUBTOTAL } from "@/lib/constants";
import { apiFetch } from "@/lib/api";
import { useOptionalPublicStore } from "@/contexts/PublicStoreContext";
import { getPublicStoreBySlug } from "@/services/catalog.service";
import Link from "next/link";

const STORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || "demo";

async function resolveStoreId(priority?: string | null) {
  if (priority) return priority;
  const store = await getPublicStoreBySlug(STORE_SLUG);
  return store?.id ?? null;
}

export default function CartPage() {
  const { items, updateQty, removeItem, total, clearCart } = useCart();
  const publicStore = useOptionalPublicStore();
  const storeIdFromContext = publicStore?.store?.id;
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; type: "percent" | "fixed" } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  const delivery = total >= FREE_SHIPPING_MIN_SUBTOTAL ? 0 : DELIVERY_FEE;
  const discount = appliedCoupon
    ? appliedCoupon.type === "percent"
      ? Math.round(total * (appliedCoupon.discount / 100))
      : appliedCoupon.discount
    : 0;
  const grand = Math.max(0, total + delivery - discount);
  const progress = FREE_SHIPPING_MIN_SUBTOTAL > 0 ? Math.min((total / FREE_SHIPPING_MIN_SUBTOTAL) * 100, 100) : 0;

  const handleApplyCoupon = useCallback(async () => {
    const code = couponCode.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      const storeId = await resolveStoreId(storeIdFromContext);
      const res = await apiFetch("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, storeId, subtotal: total }),
        skipAuth: true,
      }) as { valid: boolean; coupon?: { code: string; discount: number; type: "percent" | "fixed" }; error?: string };
      if (res.valid && res.coupon) {
        setAppliedCoupon(res.coupon);
        setCouponCode("");
      } else {
        setCouponError(res.error || "Invalid coupon");
      }
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : "Failed to validate coupon");
    } finally {
      setCouponLoading(false);
    }
  }, [couponCode, total, storeIdFromContext]);

  if (items.length === 0) {
    return (
      <div className="safe-bottom flex min-h-[70vh] items-center justify-center px-4 pt-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 15 }}
            className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-zinc-100"
          >
            <ShoppingBag className="h-10 w-10 text-zinc-400" strokeWidth={1.5} />
          </motion.div>
          <h2 className="text-xl font-bold text-zinc-900">Your cart is empty</h2>
          <p className="mt-2 text-sm text-zinc-500">Browse products and add what you love.</p>
          <Button size="lg" className="mt-6 h-12 rounded-xl px-8 font-bold shadow-lg shadow-zinc-900/10" asChild>
            <Link href="/products">Shop products</Link>
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="safe-bottom pb-28 pt-8 md:pt-10">
      <div className="shop-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/20">
              <ShoppingBag className="h-5 w-5" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-zinc-900">Your Cart</h1>
              <p className="text-xs text-zinc-500">
                {items.length} item{items.length !== 1 ? "s" : ""} · {formatCurrency(total)}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Free delivery progress */}
        {total < FREE_SHIPPING_MIN_SUBTOTAL && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 rounded-2xl border border-emerald-200/60 bg-gradient-to-r from-emerald-50 to-teal-50 p-4"
          >
            <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
              <span>
                <Truck className="mr-1.5 inline h-3.5 w-3.5" strokeWidth={2} />
                Add {formatCurrency(FREE_SHIPPING_MIN_SUBTOTAL - total)} more for free delivery
              </span>
              <span className="font-bold">{Math.round(progress)}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-emerald-100">
              <motion.div
                className="h-full rounded-full bg-emerald-500"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </motion.div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
          {/* Items */}
          <div className="order-2 lg:order-1 space-y-3">
            <AnimatePresence mode="popLayout">
              {items.map((item) => (
                <motion.div
                  key={item.lineKey}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <CartItem
                    item={item}
                    onPlus={() => updateQty(item.lineKey, item.qty + 1)}
                    onMinus={() => updateQty(item.lineKey, item.qty - 1)}
                    onRemove={() => removeItem(item.lineKey)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="flex items-center justify-between rounded-2xl border border-zinc-200/60 bg-white px-5 py-4 shadow-sm">
              <button
                onClick={() => { if (window.confirm("Clear all items?")) items.forEach((item) => removeItem(item.lineKey)); }}
                className="flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" strokeWidth={2} />
                Clear cart
              </button>
              <Link href="/products" className="flex items-center gap-2 text-sm font-medium text-emerald-600 transition-colors hover:text-emerald-700">
                Continue Shopping
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </div>

          {/* Summary */}
          <div className="order-1 lg:order-2">
            <div className="lg:sticky lg:top-24 space-y-4">
              {/* Coupon */}
              <div className="rounded-2xl border border-zinc-200/60 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="h-4 w-4 text-rose-500" />
                  <h2 className="text-sm font-semibold text-zinc-800">Coupon Code</h2>
                </div>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Percent className="h-4 w-4 text-emerald-600" />
                      <span className="text-sm font-semibold text-emerald-700">{appliedCoupon.code}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-600">
                        {appliedCoupon.type === "percent" ? `${appliedCoupon.discount}% OFF` : `-${formatCurrency(appliedCoupon.discount)}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppliedCoupon(null)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg text-emerald-400 hover:bg-emerald-100 hover:text-red-500 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <Input
                        value={couponCode}
                        onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponError(""); }}
                        placeholder="Enter code"
                        className={cn("h-10 rounded-xl pl-9 text-sm", couponError && "border-red-400")}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleApplyCoupon(); } }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading || !couponCode.trim()}
                      className="h-10 rounded-xl px-4 text-sm"
                    >
                      {couponLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" /> : "Apply"}
                    </Button>
                  </div>
                )}
                {couponError && <p className="mt-2 flex items-center gap-1 text-xs text-red-500"><AlertCircle className="h-3 w-3" />{couponError}</p>}
              </div>

              {/* Order Summary */}
              <div className="rounded-2xl border border-zinc-200/60 bg-white shadow-sm">
                <div className="border-b border-zinc-100/60 px-5 py-4">
                  <h2 className="text-base font-bold text-zinc-900">Order Summary</h2>
                </div>

                <div className="max-h-[180px] overflow-y-auto px-5 py-4">
                  {items.map((item) => (
                    <div key={item.lineKey} className="flex items-center gap-3 py-2">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                        {item.image ? (
                          <img src={item.image} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Package className="h-5 w-5 text-zinc-300" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-900">{item.name}</p>
                        {item.variantName && <p className="text-[11px] text-zinc-400">{item.variantName}</p>}
                        <p className="text-xs text-zinc-500">Qty: {item.qty}</p>
                      </div>
                      <p className="text-sm font-semibold text-zinc-900 tabular-nums">
                        {formatCurrency(item.price * item.qty)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-zinc-100/60 px-5 py-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-500">Subtotal</span>
                      <span className="font-medium text-zinc-900 tabular-nums">{formatCurrency(total)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-500">Delivery</span>
                      <span className={cn("font-medium tabular-nums", delivery === 0 ? "text-emerald-600" : "text-zinc-900")}>
                        {delivery === 0 ? "FREE" : formatCurrency(delivery)}
                      </span>
                    </div>
                    {discount > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1 text-emerald-600">
                          <Tag className="h-3 w-3" strokeWidth={2} />
                          Discount
                        </span>
                        <span className="font-medium text-emerald-600 tabular-nums">-{formatCurrency(discount)}</span>
                      </div>
                    )}
                    {delivery > 0 && (
                      <p className="text-xs text-amber-600 flex items-center gap-1">
                        <Truck className="h-3 w-3" />
                        Add {formatCurrency(FREE_SHIPPING_MIN_SUBTOTAL - total)} for free delivery
                      </p>
                    )}
                    <div className="flex items-center justify-between border-t border-zinc-100/60 pt-3">
                      <span className="text-base font-bold text-zinc-900">Total</span>
                      <span className="text-xl font-bold tracking-tight text-zinc-900 tabular-nums">
                        {formatCurrency(grand)}
                      </span>
                    </div>
                  </div>

                  <Button
                    size="xl"
                    className="mt-5 h-12 w-full rounded-xl text-[15px] font-bold shadow-lg shadow-rose-500/10"
                    asChild
                  >
                    <Link href="/checkout">
                      Proceed to Checkout
                      <svg className="ml-2 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                    </Link>
                  </Button>

                  <div className="mt-4 flex items-center justify-center gap-4 border-t border-zinc-100/60 pt-4">
                    <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Secure
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></svg>
                      COD
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      7-Day Return
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky footer */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white/95 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4 px-4 py-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Total</p>
            <p className="text-lg font-bold tracking-tight text-zinc-900 tabular-nums">
              {formatCurrency(grand)}
            </p>
            {discount > 0 && (
              <p className="text-[10px] text-emerald-600 font-medium">-{formatCurrency(discount)} saved</p>
            )}
          </div>
          <Button size="xl" className="h-12 gap-2 px-8 font-bold shadow-lg shadow-rose-500/10" asChild>
            <Link href="/checkout">Checkout</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
