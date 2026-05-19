"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2, AlertCircle, ShoppingBag, MapPin, Phone, Mail,
  User, CreditCard, Truck, ShieldCheck, RotateCcw, MessageCircle,
  Plus, Minus, X, Hash, Percent, Tag,
} from "lucide-react";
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
import { apiFetch } from "@/lib/api";
import { formatCurrency, cn } from "@/lib/utils";

const STORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || "demo";
const SECTION_VARIANTS = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, duration: 0.35 } }),
};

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

type FieldErrors = Partial<Record<"name" | "phone" | "city" | "address" | "coupon", string>>;

function CitySearchSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const ref = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!query) return CITIES;
    const q = query.toLowerCase();
    return CITIES.filter((c) => c.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => { setQuery(value); }, [value]);

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Search your city..."
          className="h-11 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm outline-none transition-colors focus:border-rose-400 focus:ring-2 focus:ring-rose-500/10"
        />
      </div>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-zinc-200 bg-white shadow-lg shadow-zinc-900/5"
          >
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-sm text-zinc-400">No cities found</li>
            ) : (
              filtered.map((city) => (
                <li
                  key={city}
                  onClick={() => { onChange(city); setQuery(city); setOpen(false); }}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm transition-colors",
                    city === value ? "bg-rose-50 text-rose-700 font-medium" : "text-zinc-700 hover:bg-zinc-50"
                  )}
                >
                  {city === value && <CheckCircle2 className="h-3.5 w-3.5 text-rose-500" />}
                  {city}
                </li>
              ))
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function CartItemRow({ item, onUpdateQty }: { item: ReturnType<typeof useCart>["items"][number]; onUpdateQty: (id: string, vId: string | undefined, qty: number) => void }) {
  const maxStock = 99;
  return (
    <div className="flex items-start gap-3 rounded-xl bg-zinc-50/50 p-3">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
        {item.image ? (
          <img src={item.image} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-300"><ShoppingBag className="h-5 w-5" /></div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900">{item.name}</p>
        {item.variantName && <p className="text-xs text-zinc-500">{item.variantName}</p>}
        <div className="mt-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white">
            <button
              type="button"
              onClick={() => onUpdateQty(item.product_id, item.variantId, Math.max(1, item.qty - 1))}
              disabled={item.qty <= 1}
              className="flex h-7 w-7 items-center justify-center text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 rounded-l-lg transition-colors"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="min-w-[1.5rem] text-center text-xs font-semibold tabular-nums text-zinc-800">{item.qty}</span>
            <button
              type="button"
              onClick={() => onUpdateQty(item.product_id, item.variantId, Math.min(maxStock, item.qty + 1))}
              disabled={item.qty >= maxStock}
              className="flex h-7 w-7 items-center justify-center text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 rounded-r-lg transition-colors"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          <span className="text-sm font-semibold text-zinc-900 tabular-nums">{formatCurrency(item.price * item.qty)}</span>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clearCart, updateQty } = useCart();
  const publicStore = useOptionalPublicStore();
  const storeIdFromContext = publicStore?.store?.id;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState(CITIES[0] ?? "Karachi");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; type: "percent" | "fixed" } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const deliveryFee = total >= FREE_SHIPPING_MIN_SUBTOTAL ? 0 : DELIVERY_FEE;

  const discount = appliedCoupon
    ? appliedCoupon.type === "percent"
      ? Math.round(total * (appliedCoupon.discount / 100))
      : appliedCoupon.discount
    : 0;

  const grand = useMemo(() => Math.max(0, total + deliveryFee - discount), [total, deliveryFee, discount]);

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
        if (data.notes) setNotes(data.notes);
      } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("checkout-form", JSON.stringify({ name, phone, email, city, address, notes }));
  }, [name, phone, email, city, address, notes]);

  useEffect(() => {
    if (items.length === 0 && !orderId) {
      router.replace("/cart");
    }
  }, [items, orderId, router]);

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

  function validate(): boolean {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = "Enter your full name";
    const clean = phone.replace(/\D/g, "");
    if (!/^(0)?3[0-9]{9}$/.test(clean)) errors.phone = "Enter valid Pakistan phone (e.g. 0300 123 4567)";
    if (!address.trim() || address.trim().length < 5) errors.address = "Enter complete delivery address";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError("Please fix the highlighted fields");
      return false;
    }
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
        notes: notes || undefined,
        couponCode: appliedCoupon?.code,
        paymentMethod: "cod",
        items: items.map((i) => ({
          productId: i.product_id,
          quantity: i.qty,
          variantId: i.variantId,
        })),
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

  if (orderId) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white to-zinc-50 px-4 pt-20">
        <div className="mx-auto max-w-md text-center">
          <Confetti />
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 15, stiffness: 200 }}
            className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 shadow-lg shadow-emerald-500/10"
          >
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h1 className="text-2xl font-bold text-zinc-900">Order Placed!</h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-500">
              Thank you! We&apos;ll call you within 24 hours to confirm your delivery.
            </p>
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
            {WHATSAPP && (
              <a
                href={`https://wa.me/${WHATSAPP}?text=Order%20ID%3A%20${orderId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl border border-emerald-200 bg-emerald-50 px-6 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Track on WhatsApp
              </a>
            )}
            <Button variant="secondary" size="lg" className="h-12 w-full rounded-xl font-semibold" asChild>
              <Link href="/products">
                <ShoppingBag className="h-4 w-4" />
                Continue Shopping
              </Link>
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="safe-bottom min-h-screen bg-gradient-to-b from-white to-zinc-50 pb-28 pt-6 md:pt-10">
      <div className="shop-container">
        <div className="mx-auto max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/20">
                <ShoppingBag className="h-5 w-5" strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-zinc-900">Checkout</h1>
                <p className="text-xs text-zinc-500">Complete your order in a few steps</p>
              </div>
            </div>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-5">
            {/* Left — Form */}
            <div className="lg:col-span-3">
              <form ref={formRef} onSubmit={placeOrder} className="space-y-5">
                {/* Section 1: Contact Info */}
                <motion.div
                  custom={0} initial="hidden" animate="visible" variants={SECTION_VARIANTS}
                  className="rounded-2xl border border-zinc-200/70 bg-white p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-center gap-2">
                    <User className="h-4 w-4 text-rose-500" />
                    <h2 className="text-sm font-semibold text-zinc-800">Contact Information</h2>
                  </div>
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-zinc-600">Full Name <span className="text-red-400">*</span></label>
                        <div className="relative">
                          <User className={cn(
                            "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
                            fieldErrors.name ? "text-red-400" : "text-zinc-400"
                          )} />
                          <Input
                            value={name}
                            onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: undefined })); }}
                            placeholder="Your full name"
                            className={cn(
                              "h-11 rounded-xl pl-9 transition-all",
                              fieldErrors.name && "border-red-400 ring-2 ring-red-500/10"
                            )}
                          />
                        </div>
                        {fieldErrors.name && <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="h-3 w-3" />{fieldErrors.name}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-zinc-600">Phone <span className="text-red-400">*</span></label>
                        <div className="relative">
                          <Phone className={cn(
                            "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
                            fieldErrors.phone ? "text-red-400" : "text-zinc-400"
                          )} />
                          <Input
                            value={phone}
                            onChange={(e) => { setPhone(formatPhone(e.target.value)); setFieldErrors((p) => ({ ...p, phone: undefined })); }}
                            placeholder="0300 123 4567"
                            className={cn(
                              "h-11 rounded-xl pl-9 transition-all",
                              fieldErrors.phone && "border-red-400 ring-2 ring-red-500/10"
                            )}
                          />
                        </div>
                        {fieldErrors.phone && <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="h-3 w-3" />{fieldErrors.phone}</p>}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-600">Email (optional)</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="h-11 rounded-xl pl-9"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Section 2: Delivery */}
                <motion.div
                  custom={1} initial="hidden" animate="visible" variants={SECTION_VARIANTS}
                  className="rounded-2xl border border-zinc-200/70 bg-white p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-center gap-2">
                    <Truck className="h-4 w-4 text-rose-500" />
                    <h2 className="text-sm font-semibold text-zinc-800">Delivery Details</h2>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-600">City <span className="text-red-400">*</span></label>
                      <CitySearchSelect
                        value={city}
                        onChange={(v) => { setCity(v); setFieldErrors((p) => ({ ...p, city: undefined })); }}
                      />
                      {fieldErrors.city && <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="h-3 w-3" />{fieldErrors.city}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-600">Delivery Address <span className="text-red-400">*</span></label>
                      <Textarea
                        value={address}
                        onChange={(e) => { setAddress(e.target.value); setFieldErrors((p) => ({ ...p, address: undefined })); }}
                        placeholder="House #, Street, Area, Near Landmark"
                        rows={2}
                        className={cn(
                          "rounded-xl text-sm transition-all",
                          fieldErrors.address && "border-red-400 ring-2 ring-red-500/10"
                        )}
                      />
                      {fieldErrors.address && <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="h-3 w-3" />{fieldErrors.address}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-600">Delivery Notes (optional)</label>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Leave at gate, call before delivery"
                        rows={1}
                        className="rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </motion.div>

                {/* Section 3: Payment */}
                <motion.div
                  custom={2} initial="hidden" animate="visible" variants={SECTION_VARIANTS}
                  className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-emerald-600" />
                    <h2 className="text-sm font-semibold text-zinc-800">Payment Method</h2>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                      <svg className="h-5 w-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-zinc-900">Cash on Delivery</p>
                        <Badge variant="success" className="text-[10px]">Recommended</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">Pay cash when your order arrives at your doorstep</p>
                    </div>
                  </div>
                </motion.div>

                {/* Coupon */}
                <motion.div
                  custom={3} initial="hidden" animate="visible" variants={SECTION_VARIANTS}
                  className="rounded-2xl border border-zinc-200/70 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-rose-500" />
                    <h2 className="text-sm font-semibold text-zinc-800">Coupon Code</h2>
                  </div>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Percent className="h-4 w-4 text-emerald-600" />
                        <span className="text-sm font-semibold text-emerald-700">{appliedCoupon.code}</span>
                        <Badge variant="success" className="text-[10px]">
                          {appliedCoupon.type === "percent" ? `${appliedCoupon.discount}% OFF` : `-${formatCurrency(appliedCoupon.discount)}`}
                        </Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAppliedCoupon(null)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-red-500 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <Input
                          value={couponCode}
                          onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponError(""); }}
                          placeholder="Enter coupon code"
                          className={cn("h-11 rounded-xl pl-9", couponError && "border-red-400")}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleApplyCoupon(); } }}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                        className="h-11 rounded-xl px-5"
                      >
                        {couponLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" /> : "Apply"}
                      </Button>
                    </div>
                  )}
                  {couponError && <p className="mt-2 flex items-center gap-1 text-xs text-red-500"><AlertCircle className="h-3 w-3" />{couponError}</p>}
                </motion.div>

                {/* Trust Badges */}
                <motion.div custom={4} initial="hidden" animate="visible" variants={SECTION_VARIANTS} className="flex flex-wrap justify-center gap-4 text-xs text-zinc-500">
                  <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Secure Checkout</span>
                  <span className="flex items-center gap-1.5"><RotateCcw className="h-3.5 w-3.5 text-blue-500" /> 7-Day Return</span>
                  <span className="flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-rose-500" /> Free Delivery over {formatCurrency(FREE_SHIPPING_MIN_SUBTOTAL)}</span>
                </motion.div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-3 rounded-xl border border-red-200/60 bg-red-50 px-4 py-3"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                    <p className="text-sm font-medium text-red-600">{error}</p>
                  </motion.div>
                )}

                {/* Mobile Submit (sticky bottom on mobile) */}
                <div className="lg:hidden fixed bottom-0 left-0 right-0 border-t border-zinc-200 bg-white px-4 py-3 shadow-lg shadow-zinc-900/10 z-30">
                  <Button type="submit" disabled={busy} size="xl" className="h-12 w-full rounded-xl text-[15px] font-bold shadow-lg">
                    {busy ? (
                      <span className="flex items-center gap-2">
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity="0.25" /><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                        Placing Order...
                      </span>
                    ) : (
                      `Place Order · ${formatCurrency(grand)}`
                    )}
                  </Button>
                </div>

                {/* Desktop Submit */}
                <div className="hidden lg:block">
                  <Button type="submit" disabled={busy} size="xl" className="h-12 w-full rounded-xl text-[15px] font-bold shadow-lg shadow-rose-500/10">
                    {busy ? (
                      <span className="flex items-center gap-2">
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity="0.25" /><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                        Placing Order...
                      </span>
                    ) : (
                      `Place Order · ${formatCurrency(grand)}`
                    )}
                  </Button>
                </div>
              </form>
            </div>

            {/* Right — Order Summary */}
            <div className="lg:col-span-2">
              <div className="sticky top-24 space-y-4">
                <motion.div
                  custom={0} initial="hidden" animate="visible" variants={SECTION_VARIANTS}
                  className="rounded-2xl border border-zinc-200/70 bg-white shadow-sm"
                >
                  <div className="border-b border-zinc-100 px-5 py-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-zinc-800">Order Summary</h2>
                      <span className="text-xs text-zinc-500">{items.length} item{items.length !== 1 ? "s" : ""}</span>
                    </div>
                  </div>
                  <div className="space-y-3 px-5 py-4">
                    {items.length === 0 ? (
                      <div className="py-8 text-center">
                        <ShoppingBag className="mx-auto h-8 w-8 text-zinc-200" />
                        <p className="mt-2 text-xs text-zinc-400">Your cart is empty</p>
                      </div>
                    ) : (
                      <>
                        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {items.map((item) => (
                            <CartItemRow key={item.lineKey} item={item} onUpdateQty={(_pid, _vid, qty) => updateQty(item.lineKey, qty)} />
                        ))}
                        </div>

                        <div className="border-t border-zinc-100 pt-3 space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-zinc-500">Subtotal</span>
                            <span className="font-medium text-zinc-900 tabular-nums">{formatCurrency(total)}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-zinc-500">Delivery</span>
                            <span className={cn("font-medium tabular-nums", deliveryFee === 0 ? "text-emerald-600" : "text-zinc-900")}>
                              {deliveryFee === 0 ? "FREE" : formatCurrency(deliveryFee)}
                            </span>
                          </div>
                          {discount > 0 && (
                            <div className="flex items-center justify-between text-sm">
                              <span className="flex items-center gap-1 text-emerald-600">
                                <Tag className="h-3 w-3" />
                                Discount
                              </span>
                              <span className="font-medium text-emerald-600 tabular-nums">-{formatCurrency(discount)}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                            <span className="text-base font-bold text-zinc-900">Total</span>
                            <span className="text-lg font-bold text-zinc-900 tabular-nums">{formatCurrency(grand)}</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>

                {/* Delivery Estimate */}
                <motion.div
                  custom={1} initial="hidden" animate="visible" variants={SECTION_VARIANTS}
                  className="rounded-2xl border border-zinc-200/70 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <Truck className="h-4 w-4 mt-0.5 text-zinc-400" />
                    <div>
                      <p className="text-xs font-semibold text-zinc-700">Delivery Estimate</p>
                      <p className="mt-0.5 text-xs text-zinc-500">Usually delivered within 3-5 business days across Pakistan</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    <RotateCcw className="h-4 w-4 mt-0.5 text-zinc-400" />
                    <div>
                      <p className="text-xs font-semibold text-zinc-700">Easy Returns</p>
                      <p className="mt-0.5 text-xs text-zinc-500">7-day return policy. Contact us if anything is wrong.</p>
                    </div>
                  </div>
                </motion.div>

                <div className="hidden lg:block">
                  <Link
                    href="/cart"
                    className="flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
                  >
                    &larr; Back to cart
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
