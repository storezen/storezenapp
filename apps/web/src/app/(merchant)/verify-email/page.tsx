"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

type State = "loading" | "verified" | "error" | "resend-sent" | "idle";

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const [state, setState] = useState<State>(token ? "loading" : "idle");
  const [message, setMessage] = useState("");
  const emailParam = searchParams.get("email");
  const [resendEmail, setResendEmail] = useState(emailParam || "");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    async function verify() {
      try {
        await apiFetch("/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ token }),
          skipAuth: true,
        });
        setState("verified");
        setTimeout(() => router.push("/account"), 3000);
      } catch (err) {
        setState("error");
        setMessage(err instanceof Error ? err.message : "Verification failed");
      }
    }
    verify();
  }, [token, router]);

  const handleResend = useCallback(async () => {
    if (!resendEmail) return;
    setResending(true);
    try {
      await apiFetch("/auth/resend-verification/public", {
        method: "POST",
        body: JSON.stringify({ email: resendEmail }),
        skipAuth: true,
      });
      setState("resend-sent");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to resend");
    } finally {
      setResending(false);
    }
  }, [resendEmail]);

  if (state === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-600" />
          <p className="mt-4 text-zinc-600">Verifying your email...</p>
        </motion.div>
      </div>
    );
  }

  if (state === "verified") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
          <h1 className="mt-4 text-2xl font-bold text-zinc-900">Email Verified!</h1>
          <p className="mt-2 text-zinc-500">Redirecting to your dashboard...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl border border-zinc-200/80 bg-white p-8 shadow-xl shadow-zinc-200/40 text-center"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100">
          <Mail className="h-8 w-8 text-emerald-600" />
        </div>

        {state === "idle" && (
          <>
            <h1 className="mt-4 text-xl font-bold text-zinc-900">Check your email</h1>
            <p className="mt-2 text-sm text-zinc-500">
              We sent a verification link to your email. Click the link to verify your account.
            </p>
            <div className="mt-6 space-y-3">
              <Input
                type="email"
                placeholder="Enter your email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                className="h-12 rounded-xl"
              />
              <Button
                onClick={handleResend}
                loading={resending}
                className="h-12 w-full rounded-xl font-bold"
              >
                Resend verification email
              </Button>
            </div>
            <p className="mt-4 text-xs text-zinc-400">
              Didn&apos;t receive it? Check your spam folder or try a different email address.
            </p>
          </>
        )}

        {state === "resend-sent" && (
          <>
            <h1 className="mt-4 text-xl font-bold text-zinc-900">Email sent</h1>
            <p className="mt-2 text-sm text-zinc-500">
              If an account with that email exists, a verification link has been sent.
            </p>
            <Button
              onClick={() => router.push("/login")}
              className="mt-6 h-12 w-full rounded-xl font-bold"
            >
              Back to login
            </Button>
          </>
        )}

        {state === "error" && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="mt-4 text-xl font-bold text-zinc-900">Verification failed</h1>
            <p className="mt-2 text-sm text-red-600">{message}</p>
            <div className="mt-6 space-y-3">
              <Input
                type="email"
                placeholder="Enter your email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                className="h-12 rounded-xl"
              />
              <Button
                onClick={handleResend}
                loading={resending}
                className="h-12 w-full rounded-xl font-bold"
              >
                Resend verification email
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
