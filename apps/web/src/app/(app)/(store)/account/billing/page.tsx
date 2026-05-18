"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Check, X as XIcon, ArrowUpRight, Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { authFetch } from "@/lib/api";

type Plan = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  interval: string;
  featured: boolean;
  features: string[];
  limits: Record<string, number>;
  trialDays: number;
};

type Subscription = {
  id: string;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  trialStart: string | null;
  trialEnd: string | null;
  canceledAt: string | null;
};

type Invoice = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paidAt: string | null;
  invoiceUrl: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  createdAt: string;
};

export default function BillingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<{ subscription: Subscription; plan: Plan } | null>(null);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, subRes, usageRes, invoiceRes] = await Promise.all([
        authFetch("/billing/plans"),
        authFetch("/billing/subscription"),
        authFetch("/billing/usage"),
        authFetch("/billing/invoices"),
      ]);
      setPlans((plansRes as any).plans ?? []);
      setSubscription((subRes as any) ?? null);
      setUsage((usageRes as any).usage ?? {});
      setLimits((usageRes as any).limits ?? {});
      setInvoices((invoiceRes as any).invoices ?? []);
    } catch (e: any) {
      if (e?.message !== "UNAUTHORIZED") {
        setError("Failed to load billing data");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  async function handleUpgrade(planSlug: string) {
    setActionLoading(planSlug);
    setError(null);
    try {
      const res = await authFetch("/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ planSlug }),
        headers: { "Content-Type": "application/json" },
      });
      const { url } = res as any;
      if (url) window.location.href = url;
    } catch (e: any) {
      setError(e?.message ?? "Failed to create checkout session");
    } finally {
      setActionLoading(null);
    }
  }

  async function handlePortal() {
    setActionLoading("portal");
    setError(null);
    try {
      const res = await authFetch("/billing/portal", { method: "POST" });
      const { url } = res as any;
      if (url) window.location.href = url;
    } catch (e: any) {
      setError(e?.message ?? "Failed to open billing portal");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleCancel() {
    if (!confirm("Are you sure? Your subscription will be canceled at the end of the current billing period.")) return;
    setActionLoading("cancel");
    setError(null);
    try {
      await authFetch("/billing/cancel", { method: "POST" });
      setSuccess("Subscription will be canceled at the end of the billing period.");
      await loadData();
    } catch (e: any) {
      setError(e?.message ?? "Failed to cancel");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleResume() {
    setActionLoading("resume");
    setError(null);
    try {
      await authFetch("/billing/resume", { method: "POST" });
      setSuccess("Subscription resumed.");
      await loadData();
    } catch (e: any) {
      setError(e?.message ?? "Failed to resume");
    } finally {
      setActionLoading(null);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!user) return null;

  const currentPlan = subscription?.plan;
  const isFree = currentPlan?.slug === "free";
  const isTrialing = subscription?.subscription?.status === "trialing";
  const isCanceled = !!subscription?.subscription?.canceledAt;
  const trialEnd = subscription?.subscription?.trialEnd;

  const usageBars = [
    { key: "products", label: "Products", current: usage.products ?? 0, limit: limits.products ?? 0 },
    { key: "orders_monthly", label: "Orders / month", current: usage.orders_monthly ?? 0, limit: limits.orders_monthly ?? 0 },
    { key: "team_members", label: "Team members", current: usage.team_members ?? 0, limit: limits.team_members ?? 0 },
    { key: "storage_mb", label: "Storage (MB)", current: usage.storage_mb ?? 0, limit: limits.storage_mb ?? 0 },
  ];

  function formatPrice(cents: number) {
    return `$${(cents / 100).toFixed(0)}`;
  }

  function formatDate(dateStr: string | null) {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function usagePercent(current: number, limit: number): number {
    if (limit <= 0) return 100;
    return Math.min(Math.round((current / limit) * 100), 100);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Billing</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your subscription and billing</p>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
          <Check className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {/* Trial Banner */}
      {isTrialing && trialEnd && (
        <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
              <AlertCircle className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800">Trial period active</p>
              <p className="text-xs text-amber-600">
                Your trial ends {formatDate(trialEnd)}. Subscribe to keep access.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Current Plan Card */}
      {currentPlan && (
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-zinc-900">{currentPlan.name}</h2>
                {isTrialing && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-700 rounded-full">
                    TRIAL
                  </span>
                )}
                {isCanceled && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold bg-red-100 text-red-700 rounded-full">
                    CANCELED
                  </span>
                )}
              </div>
              {currentPlan.price > 0 && (
                <p className="text-sm text-zinc-500 mt-1">
                  {formatPrice(currentPlan.price)}/{currentPlan.interval}
                </p>
              )}
              {currentPlan.price === 0 && (
                <p className="text-sm text-zinc-500 mt-1">Free</p>
              )}
              {subscription?.subscription?.currentPeriodEnd && (
                <p className="text-xs text-zinc-400 mt-1">
                  Current period ends {formatDate(subscription.subscription.currentPeriodEnd)}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {!isFree && !isCanceled && (
                <button
                  onClick={handlePortal}
                  disabled={actionLoading === "portal"}
                  className="px-3 py-1.5 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  {actionLoading === "portal" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Manage"}
                </button>
              )}
              {!isFree && !isCanceled && (
                <button
                  onClick={handleCancel}
                  disabled={actionLoading === "cancel"}
                  className="px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                >
                  {actionLoading === "cancel" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cancel"}
                </button>
              )}
              {isCanceled && (
                <button
                  onClick={handleResume}
                  disabled={actionLoading === "resume"}
                  className="px-3 py-1.5 text-sm font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50"
                >
                  {actionLoading === "resume" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Resume"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Usage Bars */}
      {!isFree && (
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <h3 className="text-sm font-semibold text-zinc-900 mb-4">Usage this period</h3>
          <div className="space-y-4">
            {usageBars.map((bar) => {
              if (bar.limit === 0) return null;
              const pct = usagePercent(bar.current, bar.limit);
              const isUnlimited = bar.limit === -1;
              return (
                <div key={bar.key}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-zinc-600">{bar.label}</span>
                    <span className="font-medium text-zinc-900">
                      {isUnlimited ? (
                        <>{bar.current} / ∞</>
                      ) : (
                        <>{bar.current} / {bar.limit}</>
                      )}
                    </span>
                  </div>
                  {!isUnlimited && (
                    <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          pct >= 90 ? "bg-red-500" : pct >= 75 ? "bg-amber-500" : "bg-emerald-500",
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Plan Comparison */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-900 mb-4">Available Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans
            .filter((p) => p.slug !== "free" || isFree)
            .map((plan) => {
              const isCurrent = currentPlan?.slug === plan.slug;
              const isLoading = actionLoading === plan.slug;
              return (
                <div
                  key={plan.id}
                  className={cn(
                    "relative bg-white rounded-xl border-2 p-5 flex flex-col transition-all",
                    plan.featured && !isCurrent
                      ? "border-zinc-900 shadow-lg"
                      : isCurrent
                        ? "border-emerald-500"
                        : "border-zinc-200 hover:border-zinc-300",
                  )}
                >
                  {plan.featured && !isCurrent && (
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-zinc-900 text-white text-[10px] font-semibold rounded-full">
                      MOST POPULAR
                    </div>
                  )}
                  {isCurrent && (
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-emerald-500 text-white text-[10px] font-semibold rounded-full">
                      CURRENT
                    </div>
                  )}

                  <div className="mb-4">
                    <h4 className="text-base font-bold text-zinc-900">{plan.name}</h4>
                    <div className="mt-2">
                      <span className="text-2xl font-bold text-zinc-900">
                        {plan.price === 0 ? "Free" : formatPrice(plan.price)}
                      </span>
                      {plan.price > 0 && (
                        <span className="text-sm text-zinc-500">/{plan.interval}</span>
                      )}
                    </div>
                    {plan.description && (
                      <p className="text-xs text-zinc-500 mt-1">{plan.description}</p>
                    )}
                  </div>

                  <div className="flex-1 space-y-2 mb-5">
                    {(plan.features as string[]).map((feat, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-zinc-600">
                        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        {feat}
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleUpgrade(plan.slug)}
                    disabled={isCurrent || isLoading}
                    className={cn(
                      "w-full py-2 px-4 rounded-lg text-sm font-semibold transition-all disabled:opacity-50",
                      plan.featured && !isCurrent
                        ? "bg-zinc-900 text-white hover:bg-zinc-800"
                        : isCurrent
                          ? "bg-emerald-50 text-emerald-600 cursor-default"
                          : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
                    )}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                    ) : isCurrent ? (
                      "Current Plan"
                    ) : plan.price === 0 ? (
                      "Downgrade"
                    ) : (
                      `Upgrade to ${plan.name}`
                    )}
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      {/* Invoice History */}
      {invoices.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <h3 className="text-sm font-semibold text-zinc-900 mb-4">Invoice History</h3>
          <div className="space-y-1">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between py-2.5 border-b border-zinc-100 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center">
                    <CreditCard className="h-4 w-4 text-zinc-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {formatPrice(inv.amount)} {inv.currency.toUpperCase()}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {formatDate(inv.periodStart)} – {formatDate(inv.periodEnd)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "text-[11px] font-semibold px-2 py-0.5 rounded-full",
                      inv.status === "paid"
                        ? "bg-emerald-50 text-emerald-600"
                        : inv.status === "pending"
                          ? "bg-amber-50 text-amber-600"
                          : "bg-red-50 text-red-600",
                    )}
                  >
                    {inv.status}
                  </span>
                  {inv.invoiceUrl && (
                    <a
                      href={inv.invoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-400 hover:text-zinc-600"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}
