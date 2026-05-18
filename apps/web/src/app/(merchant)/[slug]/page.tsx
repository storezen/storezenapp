"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HomePageView } from "@/components/home/HomePageView";
import { ThemeInjector } from "@/components/ThemeInjector";
import type { HomePageContentV1 } from "@/lib/cms/homepage-block-types";

export default function CmsStorefrontPage({ params }: { params: { slug: string } }) {
  const [homePage, setHomePage] = useState<HomePageContentV1 | null>(null);
  const [themeColors, setThemeColors] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchStore() {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";
        const res = await fetch(`${baseUrl}/stores/${params.slug}`);
        if (!res.ok) throw new Error("Not found");
        const data = await res.json();
        if (data.homePage) {
          setHomePage(data.homePage as HomePageContentV1);
        }
        if (data.themeColors && typeof data.themeColors === "object") {
          setThemeColors(data.themeColors as Record<string, string>);
        }
      } catch {
        setError(true);
      }
    }
    fetchStore();
  }, [params.slug]);

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
        <p className="text-6xl font-extrabold text-zinc-200">404</p>
        <p className="mt-4 text-xl font-bold text-zinc-700">Store not found</p>
        <p className="mt-2 text-sm text-zinc-500">This store doesn&apos;t exist.</p>
        <Link href="/" className="mt-6 text-sm font-medium text-emerald-600 hover:text-emerald-700">
          &larr; Go to homepage
        </Link>
      </div>
    );
  }

  if (!homePage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      <ThemeInjector themeColors={themeColors} />
      <HomePageView initialContent={homePage} />
    </>
  );
}
