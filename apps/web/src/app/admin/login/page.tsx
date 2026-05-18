"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldAlert, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiFetch, setTokens } from "@/lib/api";

function setCookie(name: string, value: string, days = 7) {
  if (typeof document === "undefined") return;
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value}; path=/; expires=${d.toUTCString()}; sameSite=lax`;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
        skipAuth: true,
      }) as { token: string; refreshToken: string };
      if (res.token) {
        // Write to localStorage so useAuth / apiFetch can find the token
        setTokens(res.token, res.refreshToken || "");
        // Also set as cookie for middleware route protection
        setCookie("admin_token", res.token);
        if (res.refreshToken) setCookie("refreshToken", res.refreshToken, 30);
      }
      router.push("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Admin login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-2xl backdrop-blur-xl">
          <div className="text-center">
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-red-600 shadow-lg shadow-red-500/20">
              <ShieldAlert className="h-7 w-7 text-white" strokeWidth={2.5} />
            </div>
            <h1 className="text-xl font-bold text-zinc-100">Admin Panel</h1>
            <p className="mt-1 text-sm text-zinc-500">Platform administration login</p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Admin Email
              </label>
              <Input
                id="admin-email"
                type="email"
                className="mt-1.5 h-12 rounded-xl border-zinc-700 bg-zinc-800/50 text-zinc-100 placeholder:text-zinc-500"
                placeholder="admin@storezen.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Password
              </label>
              <div className="relative mt-1.5">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  className="h-12 rounded-xl border-zinc-700 bg-zinc-800/50 pr-12 text-zinc-100 placeholder:text-zinc-500"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-700 hover:text-zinc-300"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide" : "Show"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="h-12 w-full rounded-xl bg-red-600 text-[15px] font-bold text-white shadow-lg shadow-red-600/20 hover:bg-red-500"
            >
              Sign in to Admin
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-zinc-600">
            <a href="/login" className="text-zinc-500 hover:text-zinc-300 underline">
              Store owner login
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
