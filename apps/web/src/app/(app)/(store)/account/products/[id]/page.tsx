"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, Trash2, ExternalLink } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/notifications/toast-system";
import { useConfirmModal } from "@/components/ui/notifications/modal-system";
import { useAuth } from "@/hooks/use-auth";
import { ProductForm } from "@/components/products/ProductForm";
import type { Product } from "@/types";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const productId = params.id as string;
  const toast = useToast();
  const { user } = useAuth();
  const { deleteProduct } = useConfirmModal();

  const [product, setProduct] = useState<Product | null>(null);
  const [fetching, setFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!productId) return;
    authFetch(`/products/${productId}`)
      .then((data) => {
        setProduct(data as Product);
        if (searchParams.get("created") === "true") {
          toast.withAction({
            type: "success",
            title: "Product published successfully 🎉",
            message: "",
            duration: 8000,
            action: {
              label: "View Live Store",
              onClick: () => window.open(`/${user?.storeSlug || ""}`, "_blank"),
            },
          });
        }
      })
      .catch(() => {
        toast.error("Product not found");
        router.push("/account/products");
      })
      .finally(() => setFetching(false));
  }, [productId, router, toast, searchParams, user?.storeSlug]);

  async function handleSave(data: Record<string, unknown>) {
    setIsSaving(true);
    try {
      await authFetch(`/products/${productId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      router.push(`/account/products/${productId}?updated=true`);
    } catch {
      toast.error("Failed to update product");
    } finally {
      setIsSaving(false);
    }
  }

  useEffect(() => {
    if (searchParams.get("updated") === "true" && !fetching) {
      toast.withAction({
        type: "success",
        title: "Product updated successfully 🎉",
        message: "",
        duration: 8000,
        action: {
          label: "View Live Store",
          onClick: () => window.open(`/${user?.storeSlug || ""}`, "_blank"),
        },
      });
    }
  }, [searchParams, fetching, toast, user?.storeSlug]);

  function handleDelete() {
    deleteProduct(async () => {
      try {
        await authFetch(`/products/${productId}`, { method: "DELETE" });
        toast.success("Product deleted");
        router.push("/account/products");
      } catch {
        toast.error("Failed to delete product");
      }
    });
  }

  if (fetching) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="h-6 w-32 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="h-48 bg-zinc-100 rounded-xl animate-pulse" />
        <div className="h-48 bg-zinc-100 rounded-xl animate-pulse" />
        <div className="h-32 bg-zinc-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/account/products" className="p-1.5 hover:bg-zinc-100 rounded-lg transition-colors">
            <ArrowLeft className="h-5 w-5 text-zinc-500" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-zinc-900">Edit Product</h1>
            <p className="text-xs text-zinc-500">{product.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/${user?.storeSlug || ""}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Store
          </Link>
          <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-1.5" />
            Delete
          </Button>
        </div>
      </div>
      <ProductForm product={product} onSave={handleSave} isSaving={isSaving} />
    </div>
  );
}
