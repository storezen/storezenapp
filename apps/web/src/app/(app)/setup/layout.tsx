"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const STEPS = [
  { href: "/setup/business", label: "Business" },
  { href: "/setup/theme", label: "Theme" },
  { href: "/setup/branding", label: "Branding" },
  { href: "/setup/product", label: "Product" },
  { href: "/setup/shipping", label: "Shipping" },
  { href: "/setup/marketing", label: "Marketing" },
  { href: "/setup/done", label: "Launch" },
];

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  const currentIdx = STEPS.findIndex((s) => pathname.startsWith(s.href));

  if (loading || !mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500">
            <span className="text-sm font-bold text-white">Z</span>
          </div>
          <span className="text-sm font-semibold text-zinc-900">Set up your store</span>
        </div>
        {currentIdx < STEPS.length - 1 && (
          <button
            onClick={() => router.push("/account")}
            className="text-xs text-zinc-400 hover:text-zinc-600 underline"
          >
            Skip for now
          </button>
        )}
      </header>

      <div className="overflow-x-auto border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-center gap-0 px-4 py-3 sm:gap-1">
          {STEPS.map((step, i) => {
            const done = i < currentIdx;
            const active = i === currentIdx;
            return (
              <div key={step.href} className="flex items-center gap-0 sm:gap-1">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <div
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors sm:h-7 sm:w-7 sm:text-xs",
                      done && "bg-emerald-500 text-white",
                      active && "border-2 border-emerald-500 bg-emerald-50 text-emerald-600",
                      !done && !active && "bg-zinc-100 text-zinc-400",
                    )}
                  >
                    {done ? <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : i + 1}
                  </div>
                  <span
                    className={cn(
                      "hidden text-[11px] font-medium sm:inline",
                      active && "text-zinc-900",
                      done && "text-emerald-600",
                      !done && !active && "text-zinc-400",
                    )}
                  >
                    {step.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "mx-0.5 h-px w-3 sm:mx-1.5 sm:w-6",
                      done ? "bg-emerald-400" : "bg-zinc-200",
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <main className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
