"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div className="mx-auto my-10 max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <h2 className="text-xl font-bold text-red-700">Critical Error</h2>
          <p className="mt-2 text-sm text-red-600">The application encountered a critical error. Please refresh or contact support.</p>
          <p className="mt-1 text-xs text-red-400">{error.message}</p>
          <Button onClick={reset} className="mt-4">
            Try again
          </Button>
        </div>
      </body>
    </html>
  );
}
