"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PremiumHomePage } from "@/components/home/PremiumHomePage";

export default function CmsStorefrontPage({ params }: { params: { slug: string } }) {
  const [storeData, setStoreData] = useState<{ name: string; active: boolean } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStore() {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";
        const res = await fetch(`${baseUrl}/stores/${params.slug}`);
        if (!res.ok) throw new Error("Not found");
        const data = await res.json();
        setStoreData(data);
      } catch {
        setStoreData(null);
      } finally {
        setLoading(false);
      }
    }
    fetchStore();
  }, [params.slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!storeData) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
        <p className="text-6xl font-extrabold text-zinc-200">404</p>
        <p className="mt-4 text-xl font-bold text-zinc-700">Page not found</p>
        <p className="mt-2 text-sm text-zinc-500">This page doesn&apos;t exist.</p>
        <Link href="/" className="mt-6 text-sm font-medium text-emerald-600 hover:text-emerald-700">
          &larr; Go to homepage
        </Link>
      </div>
    );
  }

  return <PremiumHomePage />;
}
