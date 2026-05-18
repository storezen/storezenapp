"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Sparkles,
  X,
  ImageIcon,
  Loader2,
  Upload,
  Eye,
  EyeOff,
  Info,
  DollarSign,
  Image as ImageIcon2,
  Search,
  Settings,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

const TABS = [
  { id: "details", label: "Details", icon: Info },
  { id: "pricing", label: "Pricing", icon: DollarSign },
  { id: "media", label: "Media", icon: ImageIcon2 },
  { id: "seo", label: "SEO", icon: Search },
  { id: "settings", label: "Settings", icon: Settings },
];

interface ProductFormData {
  name: string;
  description: string;
  urduDescription: string;
  price: string;
  salePrice: string;
  costPrice: string;
  stock: string;
  lowStockThreshold: string;
  trackInventory: boolean;
  category: string;
  productType: string;
  sku: string;
  barcode: string;
  vendor: string;
  tags: string;
  metaTitle: string;
  metaDesc: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface Props {
  product?: Product;
  onSave: (data: Record<string, unknown>) => Promise<{ id: string } | void>;
  isSaving: boolean;
}

export function ProductForm({ product, onSave, isSaving }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState("details");
  const [form, setForm] = useState<ProductFormData>({
    name: "",
    description: "",
    urduDescription: "",
    price: "",
    salePrice: "",
    costPrice: "",
    stock: "0",
    lowStockThreshold: "5",
    trackInventory: true,
    category: "",
    productType: "",
    sku: "",
    barcode: "",
    vendor: "",
    tags: "",
    metaTitle: "",
    metaDesc: "",
    isActive: true,
    isFeatured: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [images, setImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || "",
        description: product.description || "",
        urduDescription: product.urdu_description || "",
        price: String(product.price || ""),
        salePrice: String(product.sale_price || ""),
        costPrice: String(product.cost_price || ""),
        stock: String(product.stock ?? 0),
        lowStockThreshold: String(product.low_stock_threshold ?? 5),
        trackInventory: product.track_inventory !== false,
        category: product.category || "",
        productType: product.product_type || "",
        sku: product.sku || "",
        barcode: product.barcode || "",
        vendor: product.vendor || "",
        tags: (product.tags || []).join(", "),
        metaTitle: product.meta_title || "",
        metaDesc: product.meta_desc || "",
        isActive: product.is_active !== false,
        isFeatured: product.is_featured || false,
      });
      setImages(product.images || []);
    }
  }, [product]);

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

  function setField<K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Product name is required";
    const price = parseFloat(form.price);
    if (!form.price || isNaN(price) || price <= 0) errs.price = "Valid price required";
    setErrors(errs);
    if (errs.name) setTab("details");
    else if (errs.price) setTab("pricing");
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description || null,
      urduDescription: form.urduDescription || null,
      price: parseFloat(form.price),
      salePrice: form.salePrice ? parseFloat(form.salePrice) : null,
      costPrice: form.costPrice ? parseFloat(form.costPrice) : null,
      stock: parseInt(form.stock) || 0,
      lowStockThreshold: parseInt(form.lowStockThreshold) || 5,
      trackInventory: form.trackInventory,
      category: form.category || null,
      productType: form.productType || null,
      sku: form.sku || null,
      barcode: form.barcode || null,
      vendor: form.vendor || null,
      tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      metaTitle: form.metaTitle || null,
      metaDesc: form.metaDesc || null,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      images,
      isDraft: !form.isActive,
    };
    await onSave(payload);
  }

  async function handleAiGenerate() {
    if (!form.name.trim()) {
      setErrors((prev) => ({ ...prev, name: "Enter product name first" }));
      setTab("details");
      return;
    }
    setGeneratingAi(true);
    try {
      const result = (await authFetch("/ai/generate-description", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          category: form.category || "General",
          features: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        }),
      })) as {
        description?: string;
        urdu_description?: string;
        meta_title?: string;
        meta_desc?: string;
      };
      if (result.description && !product?.description) setField("description", result.description);
      if (result.urdu_description && !product?.urdu_description) setField("urduDescription", result.urdu_description);
      if (result.meta_title && !product?.meta_title) setField("metaTitle", result.meta_title);
      if (result.meta_desc && !product?.meta_desc) setField("metaDesc", result.meta_desc);
    } catch {
      // silent
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 10 * 1024 * 1024) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = (await authFetch("/media/upload", {
        method: "POST",
        body: formData,
      })) as { url?: string };
      if (result.url) setImages((prev) => [...prev, result.url!]);
    } catch {
      // silent
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addImageUrl(url: string) {
    if (url && !images.includes(url)) setImages((prev) => [...prev, url]);
    setImageUrl("");
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function moveImage(from: number, to: number) {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    [next[from], next[to]] = [next[to], next[from]];
    setImages(next);
  }

  const seoMetaTitle = form.metaTitle || form.name;
  const seoMetaDesc = form.metaDesc || form.description?.slice(0, 160);

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardContent className="p-0">
          {/* Tab bar — horizontal scroll on mobile */}
          <div className="flex overflow-x-auto border-b border-zinc-100 scrollbar-none">
            {TABS.map((t) => {
              const active = tab === t.id;
              const hasError =
                (t.id === "details" && errors.name) ||
                (t.id === "pricing" && errors.price);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-4 py-3 text-xs font-medium whitespace-nowrap border-b-2 transition-colors shrink-0",
                    active
                      ? "border-zinc-900 text-zinc-900"
                      : "border-transparent text-zinc-400 hover:text-zinc-600",
                    hasError && "text-red-500"
                  )}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 sm:p-5">
            {/* ===== TAB: Details ===== */}
            {tab === "details" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>
                    Product name <Required />
                  </Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="e.g. Wireless Bluetooth Earbuds"
                    className="h-11"
                  />
                  {errors.name && <ErrorText>{errors.name}</ErrorText>}
                </div>

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 space-y-1.5">
                      <Label>Description</Label>
                      <Textarea
                        value={form.description}
                        onChange={(e) => setField("description", e.target.value)}
                        placeholder="Describe your product..."
                        rows={4}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAiGenerate}
                      disabled={generatingAi}
                      className="mt-6 shrink-0 gap-1.5"
                    >
                      {generatingAi ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {generatingAi ? "..." : "AI Write"}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5" ref={categoryRef}>
                    <Label>Category</Label>
                    <div className="relative">
                      <Input
                        value={form.category}
                        onChange={(e) => {
                          setField("category", e.target.value);
                          setShowCategorySuggestions(true);
                        }}
                        onFocus={() => setShowCategorySuggestions(true)}
                        placeholder="e.g. Electronics"
                        className="h-11"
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
                    <Label>Vendor / Brand</Label>
                    <Input
                      value={form.vendor}
                      onChange={(e) => setField("vendor", e.target.value)}
                      placeholder="Brand name"
                      className="h-11"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Tags (comma separated)</Label>
                  <Input
                    value={form.tags}
                    onChange={(e) => setField("tags", e.target.value)}
                    placeholder="wireless, bluetooth, sale"
                    className="h-11"
                  />
                </div>
              </div>
            )}

            {/* ===== TAB: Pricing ===== */}
            {tab === "pricing" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>
                      Regular price (PKR) <Required />
                    </Label>
                    <Input
                      type="number"
                      value={form.price}
                      onChange={(e) => setField("price", e.target.value)}
                      placeholder="0"
                      className="h-11"
                      min="0"
                      step="0.01"
                    />
                    {errors.price && <ErrorText>{errors.price}</ErrorText>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Sale price (PKR)</Label>
                    <Input
                      type="number"
                      value={form.salePrice}
                      onChange={(e) => setField("salePrice", e.target.value)}
                      placeholder="0"
                      className="h-11"
                      min="0"
                      step="0.01"
                    />
                    {form.salePrice && parseFloat(form.salePrice) >= parseFloat(form.price) && (
                      <p className="text-xs text-amber-600 mt-1">Sale price should be lower than regular price</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Cost price (PKR)</Label>
                    <Input
                      type="number"
                      value={form.costPrice}
                      onChange={(e) => setField("costPrice", e.target.value)}
                      placeholder="0"
                      className="h-11"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-100">
                  <div className="space-y-1.5">
                    <Label>SKU</Label>
                    <Input
                      value={form.sku}
                      onChange={(e) => setField("sku", e.target.value)}
                      placeholder="e.g. WB-EARBUDS-001"
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Barcode</Label>
                    <Input
                      value={form.barcode}
                      onChange={(e) => setField("barcode", e.target.value)}
                      placeholder="Barcode / UPC"
                      className="h-11"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ===== TAB: Media ===== */}
            {tab === "media" && (
              <div className="space-y-4">
                <div className="space-y-3">
                  <Label>Product Images</Label>
                  <p className="text-xs text-zinc-400">First image is the main product image</p>

                  {/* Thumbnail grid */}
                  {images.length > 0 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {images.map((url, i) => (
                        <div key={i} className="relative group aspect-square rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50">
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          {i === 0 && (
                            <span className="absolute top-1 left-1 bg-zinc-900 text-white text-[9px] px-1.5 py-0.5 rounded font-medium">
                              Main
                            </span>
                          )}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                            {i > 0 && (
                              <button type="button" onClick={() => moveImage(i, 0)}
                                className="px-1.5 py-0.5 bg-white rounded text-[10px] text-zinc-600 hover:bg-zinc-100 font-medium">
                                Set main
                              </button>
                            )}
                            <button type="button" onClick={() => removeImage(i)}
                              className="p-1 bg-red-500 text-white rounded-full hover:bg-red-600">
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Upload area */}
                  <div className="border-2 border-dashed border-zinc-200 rounded-xl p-5 text-center hover:border-zinc-300 transition-colors">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    {uploading ? (
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-zinc-300" />
                        <p className="text-sm text-zinc-500">Uploading...</p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex flex-col items-center gap-2 w-full"
                      >
                        <div className="h-10 w-10 rounded-full bg-zinc-100 flex items-center justify-center">
                          <Upload className="h-5 w-5 text-zinc-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-zinc-600">Click to upload</p>
                          <p className="text-xs text-zinc-400 mt-0.5">JPEG, PNG, WebP • Max 10MB</p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Paste URL */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-px bg-zinc-200" />
                    <span className="text-xs text-zinc-400">or paste URL</span>
                    <div className="flex-1 h-px bg-zinc-200" />
                  </div>

                  <div className="flex gap-2">
                    <Input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://... (paste image URL)"
                      className="h-10 text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); addImageUrl(imageUrl); }
                      }}
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={() => addImageUrl(imageUrl)} disabled={!imageUrl}>
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* ===== TAB: SEO ===== */}
            {tab === "seo" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Meta title</Label>
                  <Input
                    value={form.metaTitle}
                    onChange={(e) => setField("metaTitle", e.target.value)}
                    placeholder={form.name || "Product title"}
                    className="h-11"
                  />
                  <p className={cn("text-xs mt-1", form.metaTitle.length > 60 ? "text-red-500" : "text-zinc-400")}>
                    {form.metaTitle.length}/60 characters
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label>Meta description</Label>
                  <Textarea
                    value={form.metaDesc}
                    onChange={(e) => setField("metaDesc", e.target.value)}
                    placeholder={form.description?.slice(0, 160) || "Product description for search results"}
                    rows={3}
                  />
                  <p className={cn("text-xs mt-1", form.metaDesc.length > 160 ? "text-red-500" : "text-zinc-400")}>
                    {form.metaDesc.length}/160 characters
                  </p>
                </div>

                {/* Google Preview */}
                <div className="bg-white border border-zinc-200 rounded-lg p-3 space-y-0.5 max-w-md">
                  <p className="text-xs text-emerald-700 truncate">
                    yourstore.pk/products/{product?.slug || form.name.toLowerCase().replace(/\s+/g, "-")}
                  </p>
                  <p className="text-sm text-blue-800 font-medium truncate">
                    {seoMetaTitle || "Product Title"}
                  </p>
                  <p className="text-xs text-zinc-600 line-clamp-2">
                    {seoMetaDesc || "Product description"}
                  </p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-zinc-100">
                  <Label>Urdu description (optional)</Label>
                  <Textarea
                    value={form.urduDescription}
                    onChange={(e) => setField("urduDescription", e.target.value)}
                    placeholder="اردو میں مصنوعات کی تفصیل"
                    rows={3}
                    className="font-urdu"
                  />
                </div>
              </div>
            )}

            {/* ===== TAB: Settings ===== */}
            {tab === "settings" && (
              <div className="space-y-5">
                {/* Published */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", form.isActive ? "bg-emerald-100" : "bg-zinc-100")}>
                      {form.isActive ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-zinc-400" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-900">Published</p>
                      <p className="text-xs text-zinc-400">{form.isActive ? "Visible to customers" : "Only you can see this"}</p>
                    </div>
                  </div>
                  <Toggle checked={form.isActive} onChange={(v) => setField("isActive", v)} />
                </div>

                <div className="h-px bg-zinc-100" />

                {/* Featured */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">Featured</p>
                    <p className="text-xs text-zinc-400">Show on homepage</p>
                  </div>
                  <Toggle checked={form.isFeatured} onChange={(v) => setField("isFeatured", v)} />
                </div>

                <div className="h-px bg-zinc-100" />

                {/* Track inventory */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">Track inventory</p>
                    <p className="text-xs text-zinc-400">Monitor stock levels</p>
                  </div>
                  <Toggle checked={form.trackInventory} onChange={(v) => setField("trackInventory", v)} />
                </div>

                {form.trackInventory && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Stock quantity</Label>
                      <Input
                        type="number"
                        value={form.stock}
                        onChange={(e) => setField("stock", e.target.value)}
                        placeholder="0"
                        className="h-11"
                        min="0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Low stock alert</Label>
                      <Input
                        type="number"
                        value={form.lowStockThreshold}
                        onChange={(e) => setField("lowStockThreshold", e.target.value)}
                        placeholder="5"
                        className="h-11"
                        min="0"
                      />
                    </div>
                  </div>
                )}

                <div className="h-px bg-zinc-100" />

                <div className="space-y-1.5">
                  <Label>Product type</Label>
                  <Input
                    value={form.productType}
                    onChange={(e) => setField("productType", e.target.value)}
                    placeholder="e.g. Physical, Digital"
                    className="h-11"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-t border-zinc-100 bg-zinc-50/50 rounded-b-2xl">
            <Button type="button" variant="ghost" size="sm" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} size="sm" className="gap-2">
              {isSaving ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
              ) : (
                <><Save className="h-4 w-4" /> {product ? "Save Changes" : "Save Product"}</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

/* ── Sub-components ── */

function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-xs font-medium text-zinc-600 block">{children}</label>;
}

function Required() {
  return <span className="text-red-500 ml-0.5">*</span>;
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-red-500">{children}</p>;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        checked ? "bg-emerald-500" : "bg-zinc-300"
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform",
          checked ? "translate-x-6" : "translate-x-1"
        )}
      />
    </button>
  );
}
