"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Tag, Edit3, Trash2, Merge, Package } from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/notifications/toast-system";

interface Category {
  name: string;
  productCount: number;
}

export default function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [editName, setEditName] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [merging, setMerging] = useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = useState("");

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    setLoading(true);
    try {
      const data = (await authFetch("/categories")) as { categories?: Category[] };
      setCategories(data.categories ?? []);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  async function handleRename(oldName: string, newName: string) {
    if (!newName.trim() || newName === oldName) {
      setEditName(null);
      return;
    }
    try {
      await authFetch(`/categories/${encodeURIComponent(oldName)}`, {
        method: "PATCH",
        body: JSON.stringify({ newName: newName.trim() }),
      });
      toast.success("Category renamed");
      setEditName(null);
      loadCategories();
    } catch {
      toast.error("Failed to rename category");
    }
  }

  async function handleMerge(from: string) {
    if (!mergeTarget || mergeTarget === from) return;
    try {
      await authFetch("/categories/merge", {
        method: "POST",
        body: JSON.stringify({ from, into: mergeTarget }),
      });
      toast.success(`Merged "${from}" into "${mergeTarget}"`);
      setMerging(null);
      setMergeTarget("");
      loadCategories();
    } catch {
      toast.error("Failed to merge categories");
    }
  }

  async function handleDelete(name: string) {
    if (!window.confirm(`Delete category "${name}"? Products will become uncategorized.`)) return;
    try {
      await authFetch(`/categories/${encodeURIComponent(name)}`, {
        method: "DELETE",
      });
      toast.success(`Category "${name}" deleted`);
      loadCategories();
    } catch {
      toast.error("Failed to delete category");
    }
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    const existing = categories.find((c) => c.name.toLowerCase() === newName.trim().toLowerCase());
    if (existing) {
      toast.error("Category already exists");
      return;
    }
    try {
      await authFetch("/products", {
        method: "POST",
        body: JSON.stringify({
          name: `_category_placeholder_${Date.now()}`,
          price: 0,
          category: newName.trim(),
          isActive: false,
          isDraft: true,
          stock: 0,
        }),
      });
      toast.success(`Category "${newName.trim()}" created`);
      setNewName("");
      loadCategories();
    } catch {
      toast.error("Failed to create category");
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-6 w-36 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 bg-zinc-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/account/products"
          className="p-1.5 hover:bg-zinc-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-zinc-400" />
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-zinc-900">Categories</h1>
          <p className="text-xs text-zinc-500">
            {categories.length} categor{categories.length === 1 ? "y" : "ies"}
          </p>
        </div>
      </div>

      {/* Create new category */}
      <div className="flex gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name..."
          className="h-10"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreate();
            }
          }}
        />
        <Button
          size="sm"
          onClick={handleCreate}
          disabled={!newName.trim()}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>

      {/* Category list */}
      {categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10">
            <Tag className="h-10 w-10 text-zinc-200 mb-3" />
            <p className="text-sm font-medium text-zinc-900 mb-1">No categories yet</p>
            <p className="text-xs text-zinc-500 text-center max-w-xs">
              Categories help organize your products. Create one above or they will appear automatically when you assign categories to products.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.name}
              className="bg-white rounded-xl border border-zinc-200 p-3.5"
            >
              {editName === cat.name ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="h-9 text-sm flex-1"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleRename(cat.name, editValue);
                      }
                      if (e.key === "Escape") setEditName(null);
                    }}
                  />
                  <Button size="xs" onClick={() => handleRename(cat.name, editValue)}>
                    Save
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setEditName(null)}>
                    Cancel
                  </Button>
                </div>
              ) : merging === cat.name ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-zinc-500 shrink-0">Merge into:</span>
                  <select
                    value={mergeTarget}
                    onChange={(e) => setMergeTarget(e.target.value)}
                    className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm flex-1"
                  >
                    <option value="">Select category...</option>
                    {categories
                      .filter((c) => c.name !== cat.name)
                      .map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} ({c.productCount})
                        </option>
                      ))}
                  </select>
                  <Button
                    size="xs"
                    onClick={() => handleMerge(cat.name)}
                    disabled={!mergeTarget}
                  >
                    Merge
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      setMerging(null);
                      setMergeTarget("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100">
                    <Tag className="h-4 w-4 text-zinc-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {cat.name}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {cat.productCount} product{cat.productCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditName(cat.name);
                        setEditValue(cat.name);
                      }}
                      className="p-1.5 hover:bg-zinc-100 rounded-lg"
                      title="Rename"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-zinc-400" />
                    </button>
                    <button
                      onClick={() => {
                        setMerging(cat.name);
                        setMergeTarget("");
                      }}
                      className="p-1.5 hover:bg-zinc-100 rounded-lg"
                      title="Merge into another category"
                    >
                      <Merge className="h-3.5 w-3.5 text-zinc-400" />
                    </button>
                    <button
                      onClick={() => handleDelete(cat.name)}
                      className="p-1.5 hover:bg-red-50 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-zinc-400 hover:text-red-500" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
