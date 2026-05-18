"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Loader2,
  X,
  Check,
  ChevronLeft,
  Upload,
  ImageIcon,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

const STEPS = [
  { id: 1, label: "Details" },
  { id: 2, label: "Images" },
  { id: 3, label: "Description" },
  { id: 4, label: "Publish" },
];

interface Props {
  onSave: (data: Record<string, unknown>) => Promise<{ id: string } | void>;
  isSaving: boolean;
}

export function ProductWizard({ onSave, isSaving }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("0");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [publish, setPublish] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generatingAi, setGeneratingAi] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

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

  function validateStep(s: number): boolean {
    const errs: Record<string, string> = {};
    if (s === 1) {
      if (!name.trim()) errs.name = "Product name is required";
      const p = parseFloat(price);
      if (!price || isNaN(p) || p <= 0) errs.price = "Valid price required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function nextStep() {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, 4));
  }

  function prevStep() {
    setStep((s) => Math.max(s - 1, 1));
    setErrors({});
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(step)) return;
    const payload: Record<string, unknown> = {
      name: name.trim(),
      price: parseFloat(price),
      salePrice: salePrice ? parseFloat(salePrice) : null,
      category: category || null,
      stock: parseInt(stock) || 0,
      description: description || null,
      images,
      isActive: publish,
      trackInventory: parseInt(stock) > 0,
    };
    await onSave(payload);
  }

  async function handleAiGenerate() {
    if (!name.trim()) {
      setErrors((prev) => ({ ...prev, name: "Enter product name first" }));
      return;
    }
    setGeneratingAi(true);
    try {
      const result = (await authFetch("/ai/generate-description", {
        method: "POST",
        body: JSON.stringify({ name, category: category || "General" }),
      })) as { description?: string; urdu_description?: string };
      if (result.description) setDescription(result.description);
    } catch {
      // silent
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, image: "Only image files allowed" }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: "Max file size 10MB" }));
      return;
    }

    setUploading(true);
    setErrors((prev) => ({ ...prev, image: "" }));
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = (await authFetch("/media/upload", {
        method: "POST",
        body: formData,
      })) as { url?: string; error?: string };
      if (result.url) {
        setImages((prev) => [...prev, result.url!]);
      } else {
        setErrors((prev) => ({ ...prev, image: result.error || "Upload failed" }));
      }
    } catch {
      setErrors((prev) => ({ ...prev, image: "Upload failed" }));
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

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardContent className="p-5 sm:p-6">
          {/* Progress */}
          <div className="flex items-center justify-between mb-6">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-all",
                      step > s.id
                        ? "bg-zinc-900 text-white"
                        : step === s.id
                          ? "bg-zinc-900 text-white ring-2 ring-zinc-900/20"
                          : "bg-zinc-100 text-zinc-400"
                    )}
                  >
                    {step > s.id ? <Check className="h-3.5 w-3.5" /> : s.id}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium hidden sm:inline",
                      step >= s.id ? "text-zinc-900" : "text-zinc-400"
                    )}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "flex-1 h-0.5 mx-2 rounded",
                      step > s.id ? "bg-zinc-900" : "bg-zinc-200"
                    )}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Details */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-semibold text-zinc-900">Product Details</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Start with the basics — name and price are all you need
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-600">
                  Product name <span className="text-red-500">*</span>
                </label>
                <Input
                  ref={nameRef}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="e.g. Wireless Bluetooth Earbuds"
                  className="h-11"
                />
                {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">
                    Price (PKR) <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      if (errors.price) setErrors((prev) => ({ ...prev, price: "" }));
                    }}
                    placeholder="e.g. 2499"
                    className="h-11"
                    min="0"
                    step="1"
                  />
                  {errors.price && <p className="text-xs text-red-500">{errors.price}</p>}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">Sale price</label>
                  <Input
                    type="number"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    placeholder="e.g. 1999"
                    className="h-11"
                    min="0"
                    step="1"
                  />
                </div>
                <div className="space-y-1.5" ref={categoryRef}>
                  <label className="text-xs font-medium text-zinc-600">Category</label>
                  <div className="relative">
                    <Input
                      value={category}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setShowCategorySuggestions(true);
                      }}
                      onFocus={() => setShowCategorySuggestions(true)}
                      placeholder="e.g. Electronics"
                      className="h-11"
                    />
                    {showCategorySuggestions &&
                      categorySuggestions.length > 0 &&
                      category && (
                        <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-white border border-zinc-200 rounded-lg shadow-lg max-h-32 overflow-auto">
                          {categorySuggestions
                            .filter((c) =>
                              c
                                .toLowerCase()
                                .includes(category.toLowerCase())
                            )
                            .map((c) => (
                              <button
                                key={c}
                                type="button"
                                className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-50 text-zinc-700"
                                onClick={() => {
                                  setCategory(c);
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-600">Stock</label>
                  <Input
                    type="number"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="0"
                    className="h-11"
                    min="0"
                    step="1"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Images */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-semibold text-zinc-900">Product Images</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Upload images or paste image URLs
                </p>
              </div>

              {images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {images.map((url, i) => (
                    <div
                      key={i}
                      className="relative w-20 h-20 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50 group"
                    >
                      <img
                        src={url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="absolute top-0.5 right-0.5 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      {i === 0 && (
                        <span className="absolute bottom-0.5 left-0.5 bg-zinc-900/70 text-white text-[9px] px-1 rounded">
                          Main
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="border-2 border-dashed border-zinc-200 rounded-xl p-6 text-center hover:border-zinc-300 transition-colors">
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
                      <p className="text-sm font-medium text-zinc-600">
                        Click to upload
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        JPEG, PNG, WebP • Max 10MB
                      </p>
                    </div>
                  </button>
                )}
              </div>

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
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addImageUrl(imageUrl);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => addImageUrl(imageUrl)}
                  disabled={!imageUrl}
                >
                  Add
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Description */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-semibold text-zinc-900">Description</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Describe your product — or let AI write it for you
                </p>
              </div>

              <div className="space-y-2">
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell customers what makes this product special..."
                  rows={6}
                  className="text-sm"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAiGenerate}
                    disabled={generatingAi || !name.trim()}
                    className="gap-1.5"
                  >
                    {generatingAi ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {generatingAi ? "Generating..." : "Generate with AI"}
                  </Button>
                  {!name.trim() && (
                    <span className="text-xs text-zinc-400">
                      Enter a product name first
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Publish */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-semibold text-zinc-900">Ready to publish</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Review and publish your product
                </p>
              </div>

              {/* Summary card */}
              <div className="bg-zinc-50 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  {images[0] ? (
                    <img
                      src={images[0]}
                      alt=""
                      className="w-14 h-14 rounded-lg object-cover border border-zinc-200"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-zinc-200 flex items-center justify-center">
                      <ImageIcon className="h-6 w-6 text-zinc-300" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-zinc-900 truncate">
                      {name || "Unnamed Product"}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {category || "No category"} • {stock} in stock
                    </p>
                  </div>
                  <p className="text-sm font-bold text-zinc-900">
                    Rs. {parseInt(price).toLocaleString()}
                    {salePrice && (
                      <span className="ml-1 text-xs text-zinc-400 line-through">
                        Rs. {parseInt(salePrice).toLocaleString()}
                      </span>
                    )}
                  </p>
                </div>
                {description && (
                  <p className="text-xs text-zinc-500 line-clamp-2">
                    {description}
                  </p>
                )}
                {images.length > 0 && (
                  <p className="text-xs text-zinc-400">
                    {images.length} image{images.length > 1 ? "s" : ""}
                  </p>
                )}
              </div>

              {/* Publish toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border border-zinc-200">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg",
                      publish ? "bg-emerald-100" : "bg-zinc-100"
                    )}
                  >
                    {publish ? (
                      <Eye className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-zinc-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {publish ? "Published" : "Save as draft"}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {publish
                        ? "Product is visible to customers"
                        : "Only you can see this product"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPublish(!publish)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                    publish ? "bg-emerald-500" : "bg-zinc-300"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform",
                      publish ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-zinc-100">
            <div>
              {step > 1 && (
                <Button type="button" variant="ghost" size="sm" onClick={prevStep}>
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Back
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {step < 4 ? (
                <Button type="button" onClick={nextStep}>
                  Continue
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              ) : (
                <Button type="submit" disabled={isSaving} size="md">
                  {isSaving ? (
                    <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Publishing...</>
                  ) : publish ? (
                    <><Check className="h-4 w-4 mr-1" /> Publish Product</>
                  ) : (
                    <><Check className="h-4 w-4 mr-1" /> Save as Draft</>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
