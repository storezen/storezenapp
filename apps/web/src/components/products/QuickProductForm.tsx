"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, X, Sparkles, Loader2, ChevronDown } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ProductForm } from "./ProductForm";
import type { Product } from "@/types";

interface QuickFormData {
  name: string;
  price: string;
  salePrice: string;
  category: string;
  stock: string;
  description: string;
}

interface Props {
  onSave: (data: Record<string, unknown>) => Promise<{ id: string } | void>;
  isSaving: boolean;
}

export function QuickProductForm({ onSave, isSaving }: Props) {
  const [form, setForm] = useState<QuickFormData>({
    name: "",
    price: "",
    salePrice: "",
    category: "",
    stock: "0",
    description: "",
  });
  const [imageUrl, setImageUrl] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showFull, setShowFull] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    authFetch("/products?limit=200")
      .then((r) => {
        const data = r as { products?: Product[] };
        const cats = new Set<string>();
        data.products?.forEach((p) => {
          if (p.category) cats.add(p.category);
        });
        setCategorySuggestions(Array.from(cats).sort());
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (categoryRef.current && !categoryRef.current.contains(e.target as Node)) {
        setShowCategorySuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function setField<K extends keyof QuickFormData>(key: K, value: QuickFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function addImage(url: string) {
    if (url && !images.includes(url)) setImages((prev) => [...prev, url]);
    setImageUrl("");
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Product name is required";
    const price = parseFloat(form.price);
    if (!form.price || isNaN(price) || price <= 0) errs.price = "Valid price required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleAiGenerate() {
    if (!form.name.trim()) {
      setErrors((prev) => ({ ...prev, name: "Enter product name first" }));
      return;
    }
    setGeneratingAi(true);
    try {
      const result = (await authFetch("/ai/generate-description", {
        method: "POST",
        body: JSON.stringify({ name: form.name, category: form.category || "General" }),
      })) as { description?: string; urdu_description?: string };
      if (result.description) setField("description", result.description);
    } catch {
      // silent
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      price: parseFloat(form.price),
      salePrice: form.salePrice ? parseFloat(form.salePrice) : null,
      category: form.category || null,
      stock: parseInt(form.stock) || 0,
      description: form.description || null,
      images,
      isActive: true,
      trackInventory: parseInt(form.stock) > 0,
    };
    await onSave(payload);
  }

  if (showFull) {
    return (
      <div>
        <button
          onClick={() => setShowFull(false)}
          className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 mb-4 transition-colors"
        >
          <ChevronDown className="h-3 w-3 rotate-90" />
          Back to quick add
        </button>
        <ProductForm onSave={onSave} isSaving={isSaving} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-zinc-900 text-sm">Quick Add Product</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Just the essentials — fill what you need</p>
            </div>
          </div>

          {/* Name + Price row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-600">
                Product name <span className="text-red-500">*</span>
              </label>
              <Input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="e.g. Wireless Bluetooth Earbuds"
                className="h-10"
                autoFocus
              />
              {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600">
                Price (PKR) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                value={form.price}
                onChange={(e) => setField("price", e.target.value)}
                placeholder="e.g. 2499"
                className="h-10"
                min="0"
                step="1"
              />
              {errors.price && <p className="text-xs text-red-500">{errors.price}</p>}
            </div>
          </div>

          {/* Sale price + Category + Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600">Sale price (optional)</label>
              <Input
                type="number"
                value={form.salePrice}
                onChange={(e) => setField("salePrice", e.target.value)}
                placeholder="e.g. 1999"
                className="h-10"
                min="0"
                step="1"
              />
            </div>
            <div className="space-y-1.5" ref={categoryRef}>
              <label className="text-xs font-medium text-zinc-600">Category</label>
              <div className="relative">
                <Input
                  value={form.category}
                  onChange={(e) => {
                    setField("category", e.target.value);
                    setShowCategorySuggestions(true);
                  }}
                  onFocus={() => setShowCategorySuggestions(true)}
                  placeholder="e.g. Electronics"
                  className="h-10"
                />
                {showCategorySuggestions && categorySuggestions.length > 0 && form.category && (
                  <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-white border border-zinc-200 rounded-lg shadow-lg max-h-32 overflow-auto">
                    {categorySuggestions
                      .filter((c) => c.toLowerCase().includes(form.category.toLowerCase()))
                      .map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-50 text-zinc-700"
                          onClick={() => {
                            setField("category", c);
                            setShowCategorySuggestions(false);
                          }}
                        >
                          {c}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600">Stock</label>
              <Input
                type="number"
                value={form.stock}
                onChange={(e) => setField("stock", e.target.value)}
                placeholder="0"
                className="h-10"
                min="0"
                step="1"
              />
            </div>
          </div>

          {/* Image */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-600">Image</label>
            {images.length > 0 && (
              <div className="flex gap-2 mb-2">
                {images.map((url, i) => (
                  <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50 group">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-0.5 right-0.5 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste image URL... (right-click any image → Copy Image Address)"
                className="h-10 text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addImage(imageUrl);
                  }
                }}
              />
              <Button type="button" variant="secondary" size="sm" onClick={() => addImage(imageUrl)} disabled={!imageUrl}>
                Add
              </Button>
            </div>
          </div>

          {/* Description (collapsed by default) */}
          <details className="group">
            <summary className="flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-600 cursor-pointer list-none">
              <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
              Add description
            </summary>
            <div className="mt-3 space-y-2">
              <div className="flex gap-2">
                <div className="flex-1">
                  <Textarea
                    value={form.description}
                    onChange={(e) => setField("description", e.target.value)}
                    placeholder="Describe your product..."
                    rows={3}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAiGenerate}
                  disabled={generatingAi}
                  className="shrink-0 self-start mt-0 gap-1.5"
                >
                  {generatingAi ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {generatingAi ? "..." : "AI"}
                </Button>
              </div>
            </div>
          </details>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setShowFull(true)}
              className="text-xs text-zinc-400 hover:text-zinc-900 transition-colors"
            >
              Show all fields →
            </button>
            <Button type="submit" disabled={isSaving} size="md">
              {isSaving ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Saving...</>
              ) : (
                <><Plus className="h-4 w-4 mr-1" /> Add Product</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
