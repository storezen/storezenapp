"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, AlertCircle, ShoppingBag } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { CITIES, DELIVERY_FEE, FREE_SHIPPING_MIN_SUBTOTAL, WHATSAPP } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Confetti } from "@/components/ui/confetti";
import { trackPurchase } from "@/lib/analytics";
import { useOptionalPublicStore } from "@/contexts/PublicStoreContext";
import { getPublicStoreBySlug } from "@/services/catalog.service";
import { placeOrderRequest } from "@/services/checkout.service";
import { formatCurrency, cn } from "@/lib/utils";

const STORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || "demo";

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.startsWith("92")) return formatPhone("0" + digits.slice(2));
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
}

async function resolveStoreId(priority?: string | null) {
  if (priority) return priority;
  const store = await getPublicStoreBySlug(STORE_SLUG);
  return store?.id ?? null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clearCart } = useCart();
  const publicStore = useOptionalPublicStore();
  const storeIdFromContext = publicStore?.store?.id;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState(CITIES[0] ?? "Karachi");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState("");

  const deliveryFee = total >= FREE_SHIPPING_MIN_SUBTOTAL ? 0 : DELIVERY_FEE;
  const grand = useMemo(() => total + deliveryFee, [total, deliveryFee]);

  useEffect(() => {
    const saved = localStorage.getItem("checkout-form");
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.name) setName(data.name);
        if (data.phone) setPhone(data.phone);
        if (data.email) setEmail(data.email);
        if (data.city) setCity(data.city);
        if (data.address) setAddress(data.address);
      } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("checkout-form", JSON.stringify({ name, phone, email, city, address }));
  }, [name, phone, city, address]);

  function validate(): boolean {
    if (!name.trim()) { setError("Enter your name"); return false; }
    const clean = phone.replace(/\D/g, "");
    if (!/^(0)?3[0-9]{9}$/.test(clean)) { setError("Enter valid phone (e.g. 0300 123 4567)"); return false; }
    if (!address.trim() || address.trim().length < 5) { setError("Enter full address"); return false; }
    setError("");
    return true;
  }

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    if (items.length === 0) { setError("Cart is empty"); return; }

    setBusy(true);
    setError("");

    try {
      const storeId = await resolveStoreId(storeIdFromContext);
      if (!storeId) throw new Error("Store not configured");

      const res = await placeOrderRequest({
        storeId,
        customerName: name,
        customerPhone: phone.replace(/\D/g, ""),
        customerEmail: email || undefined,
        customerCity: city,
        customerAddress: address,
        items: items.map((i) => ({
          productId: i.product_id,
          quantity: i.qty,
          variantId: i.variantId,
        })),
        paymentMethod: "cod",
      });

      const data = res as { order?: { id: string }; id?: string };
      const newOrderId = data.order?.id || data.id || "";
      setOrderId(newOrderId);
      trackPurchase(newOrderId, grand);
      localStorage.removeItem("checkout-form");
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setBusy(false);
    }
  }

  // Success screen
  if (orderId) {
    return (
      <div className="mx-auto max-w-md px-4 pt-16 text-center">
        <Confetti />
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 15 }}
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100"
        >
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-2xl font-bold text-zinc-900">Order Placed!</h1>
          <p className="mt-4 text-sm text-zinc-500">We will call you within 24 hours to confirm your delivery.</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-8 space-y-3"
        >
          <Button size="lg" className="h-12 w-full rounded-xl font-bold shadow-lg" asChild>
            <Link href={`/order-confirmation/${orderId}`}>
              <CheckCircle2 className="h-4 w-4" />
              View Order Details
            </Link>
          </Button>
          <Button variant="secondary" size="lg" className="h-12 w-full rounded-xl font-semibold" asChild>
            <Link href="/products">
              <ShoppingBag className="h-4 w-4" />
              Continue Shopping
            </Link>
          </Button>
          {WHATSAPP && (
            <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 w-full rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700">
              Need help? Chat on WhatsApp
            </a>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="safe-bottom min-h-screen pb-28 pt-8 md:pt-10">
      <div className="shop-container">
        <div className="mx-auto max-w-lg">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-500/25">
                <ShoppingBag className="h-5 w-5" strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-zinc-900">Checkout</h1>
                <p className="text-xs text-zinc-500">Fill in your details to place the order</p>
              </div>
            </div>
          </motion.div>

          <form onSubmit={placeOrder} className="space-y-4">
            {/* Name + Phone */}
            <div className="rounded-2xl border border-zinc-200/60 bg-white p-5 shadow-sm space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">Name</label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">Phone</label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(formatPhone(e.target.value))}
                    placeholder="0300 123 4567"
                    className="h-11 rounded-xl"
                  />
                </div>
              </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">Email (optional)</label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 rounded-xl"
                  />
                </div>

              <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm"
                >
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-600">Address</label>
                <Textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House #, Street, Area, Near Landmark"
                  rows={2}
                  className="rounded-xl text-sm"
                />
              </div>
            </div>

            {/* Payment — COD */}
            <div className="rounded-2xl border border-emerald-200/60 bg-emerald-50/50 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
                  <svg className="h-5 w-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-900">Cash on Delivery</p>
                  <p className="text-xs text-zinc-500">Pay cash when your order arrives</p>
                </div>
                <Badge variant="success" className="ml-auto">Recommended</Badge>
              </div>
            </div>

            {/* Order Summary */}
            <div className="rounded-2xl border border-zinc-200/60 bg-white p-5 shadow-sm">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-500">Subtotal ({items.length} item{items.length !== 1 ? "s" : ""})</span>
                  <span className="font-medium text-zinc-900 tabular-nums">{formatCurrency(total)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-500">Delivery</span>
                  <span className={cn("font-medium tabular-nums", deliveryFee === 0 ? "text-emerald-600" : "text-zinc-900")}>
                    {deliveryFee === 0 ? "FREE" : formatCurrency(deliveryFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                  <span className="text-base font-bold text-zinc-900">Total</span>
                  <span className="text-lg font-bold text-zinc-900 tabular-nums">{formatCurrency(grand)}</span>
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-3 rounded-xl border border-red-200/60 bg-red-50 px-4 py-3">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <p className="text-sm font-medium text-red-600">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              disabled={busy}
              size="xl"
              className="h-12 w-full rounded-xl text-[15px] font-bold shadow-lg shadow-zinc-900/10"
            >
              {busy ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity="0.25" /><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                  Placing Order...
                </span>
              ) : (
                `Place Order · ${formatCurrency(grand)}`
              )}
            </Button>

            <Link
              href="/cart"
              className="block text-center text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
            >
              Back to cart
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
