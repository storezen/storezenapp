"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <div className="max-w-lg rounded-xl border border-red-900/50 bg-red-950/30 p-8 text-center">
        <h2 className="text-xl font-bold text-red-400">Admin Error</h2>
        <p className="mt-2 text-sm text-zinc-400">Something went wrong in the admin panel.</p>
        <p className="mt-1 text-xs text-zinc-600">{error.message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={() => window.location.href = "/admin"}>
            Back to Dashboard
          </Button>
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
