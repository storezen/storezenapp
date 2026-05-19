"use client";

import { useState, useCallback, useRef } from "react";
import { Upload, Trash2, Search, Image, Loader2, X, CheckSquare, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";

type MediaItem = {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: string;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function timeAgo(date: string) {
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const limit = 24;

  const fetchMedia = useCallback(async (searchQuery?: string, pageNum = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(pageNum),
        limit: String(limit),
      });
      if (searchQuery) params.set("search", searchQuery);
      const data = await authFetch(`/media?${params}`) as { items: MediaItem[]; total: number };
      setItems(data.items);
      setTotal(data.total);
      setPage(pageNum);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const [mounted, setMounted] = useState(false);
  if (!mounted) { setMounted(true); fetchMedia(); }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        await authFetch("/media/upload", {
          method: "POST",
          body: formData,
          headers: {},
        });
      }
      fetchMedia(search || undefined, 1);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this image?")) return;
    try {
      await authFetch(`/media/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== id));
      setSelected((prev) => { const n = new Set(prev); n.delete(id); return n; });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Delete failed");
    }
  }

  async function handleBulkDelete() {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} images?`)) return;
    setDeleting(true);
    try {
      await authFetch("/media/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      setItems((prev) => prev.filter((i) => !selected.has(i.id)));
      setSelected(new Set());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function toggleSelectAll() {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map((i) => i.id)));
  }

  const totalPages = Math.ceil(total / limit);
  const isDragging = false;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Media Library</h1>
          <p className="mt-1 text-sm text-zinc-500">{total} images</p>
        </div>
        {selected.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-zinc-500">{selected.size} selected</span>
            <Button
              onClick={handleBulkDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search images..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 pl-9 pr-3 text-sm text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 outline-none focus:border-zinc-400"
          />
        </div>
        <Button
          onClick={() => fetchMedia(search || undefined, 1)}
          className="bg-zinc-900 dark:bg-zinc-700 text-white"
        >
          Search
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
        />
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Upload
        </Button>
      </div>

      {/* Drop Zone */}
      <div
        ref={dropRef}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleUpload(e.dataTransfer.files); }}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center transition-colors",
          isDragging
            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/10"
            : "border-zinc-200 dark:border-zinc-700"
        )}
      >
        <Upload className="h-8 w-8 mx-auto mb-2 text-zinc-400" />
        <p className="text-sm text-zinc-500">Drag & drop images here, or click Upload above</p>
      </div>

      {/* Select All */}
      {items.length > 0 && (
        <button onClick={toggleSelectAll} className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
          {selected.size === items.length ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
          Select all ({items.length})
        </button>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-12">
          <Image className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
          <p className="text-sm text-zinc-500">No images yet. Upload your first image above.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "group relative rounded-lg overflow-hidden border-2 bg-zinc-100 dark:bg-zinc-800 transition-colors",
                  selected.has(item.id) ? "border-emerald-500" : "border-transparent hover:border-zinc-300 dark:hover:border-zinc-600"
                )}
              >
                <button
                  onClick={() => setPreview(item)}
                  className="block w-full aspect-square"
                >
                  <img
                    src={item.url}
                    alt={item.originalName}
                    className="w-full h-full object-cover"
                  />
                </button>
                <button
                  onClick={() => toggleSelect(item.id)}
                  className={cn(
                    "absolute top-1 left-1 p-1 rounded bg-black/50 text-white transition-opacity",
                    selected.has(item.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  )}
                >
                  {selected.has(item.id) ? <CheckSquare className="h-3 w-3" /> : <Square className="h-3 w-3" />}
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="absolute top-1 right-1 p-1 rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-1.5">
                  <p className="text-[9px] text-white truncate">{item.originalName}</p>
                  <p className="text-[9px] text-white/60">{formatBytes(item.size)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                disabled={page <= 1}
                onClick={() => fetchMedia(search || undefined, page - 1)}
                variant="outline"
                className="text-xs"
              >
                Prev
              </Button>
              <span className="text-sm text-zinc-500">Page {page} of {totalPages}</span>
              <Button
                disabled={page >= totalPages}
                onClick={() => fetchMedia(search || undefined, page + 1)}
                variant="outline"
                className="text-xs"
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Lightbox Preview */}
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-8"
          onClick={() => setPreview(null)}
        >
          <button
            onClick={() => setPreview(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={preview.url}
            alt={preview.originalName}
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-sm bg-black/50 px-4 py-2 rounded-full">
            {preview.originalName} ({formatBytes(preview.size)})
            {preview.width && preview.height && ` — ${preview.width}x${preview.height}`}
          </div>
        </div>
      )}
    </div>
  );
}