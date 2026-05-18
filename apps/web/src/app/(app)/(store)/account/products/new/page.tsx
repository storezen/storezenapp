"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sparkles, ExternalLink } from "lucide-react";
import { authFetch } from "@/lib/api";
import { useToast } from "@/components/ui/notifications/toast-system";
import { useAuth } from "@/hooks/use-auth";
import { ProductWizard } from "@/components/products/ProductWizard";

export default function NewProductPage() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave(data: Record<string, unknown>) {
    setIsSaving(true);
    try {
      const result = (await authFetch("/products", {
        method: "POST",
        body: JSON.stringify(data),
      })) as { product?: { id: string; slug?: string } };
      const slug = result?.product?.slug;

      if (result?.product?.id) {
        router.push(`/account/products/${result.product.id}?created=true`);
      } else {
        router.push("/account/products");
      }
    } catch {
      toast.error("Failed to create product");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-5">
        <Link
          href="/account/products"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-900 transition-colors mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to products
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-zinc-900">New Product</h1>
            <p className="text-xs text-zinc-500">
              4 quick steps • Only name and price required
            </p>
          </div>
        </div>
      </div>
      <ProductWizard onSave={handleSave} isSaving={isSaving} />
    </div>
  );
}
