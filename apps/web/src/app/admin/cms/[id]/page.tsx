"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Save,
  Send,
  Trash2,
  GripVertical,
  Eye,
  EyeOff,
  Settings2,
  ChevronDown,
  ChevronUp,
  Layout,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/notifications/toast-system";
import {
  BLOCK_REGISTRY,
  BLOCK_CATEGORIES,
  type BlockType,
  type BlockCategory,
} from "@/lib/cms/block-registry";

type CmsBlock = {
  id: string;
  blockType: string;
  definitionId?: string;
  settings: Record<string, unknown>;
  enabled: boolean;
  showOnDesktop: boolean;
  showOnMobile: boolean;
  styles?: Record<string, string>;
  sortOrder: number;
};

type CmsPage = {
  id: string;
  storeId: string;
  title: string;
  slug: string;
  kind: string;
  layout: CmsBlock[];
  isPublished: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoImage?: string | null;
  customHead?: string | null;
  createdAt: string;
  updatedAt: string;
};

export default function CmsPageEditor() {
  const params = useParams();
  const router = useRouter();
  const pageId = params.id as string;
  const toast = useToast();

  const [page, setPage] = useState<CmsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [expandedBlock, setExpandedBlock] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [addCategory, setAddCategory] = useState<BlockCategory | "all">("all");
  const [seoOpen, setSeoOpen] = useState(false);

  const loadPage = () => {
    setLoading(true);
    authFetch(`/cms/pages/${pageId}`)
      .then((r) => {
        const data = r as CmsPage;
        setPage(data);
      })
      .catch(() => {
        toast.error("Failed to load page");
        router.push("/admin/cms");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadPage(); }, [pageId]);

  const handleSaveLayout = async () => {
    if (!page) return;
    setSaving(true);
    try {
      const layout = page.layout.map((b, i) => ({ ...b, sortOrder: i }));
      await authFetch(`/cms/pages/${pageId}`, {
        method: "PATCH",
        body: JSON.stringify({ layout }),
      });
      setDirty(false);
      toast.success("Page saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!page) return;
    if (dirty) await handleSaveLayout();
    try {
      await authFetch(`/cms/pages/${pageId}/publish`, { method: "POST" });
      toast.success("Page published");
      loadPage();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to publish");
    }
  };

  const updateMeta = async (field: string, value: string) => {
    try {
      await authFetch(`/cms/pages/${pageId}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: value }),
      });
      toast.success("Updated");
      loadPage();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update");
    }
  };

  const addBlock = (blockType: string) => {
    if (!page) return;
    const def = BLOCK_REGISTRY[blockType as BlockType];
    const newBlock: CmsBlock = {
      id: `${blockType}-${Date.now()}`,
      blockType,
      settings: def ? { ...def.defaults } : {},
      enabled: true,
      showOnDesktop: true,
      showOnMobile: true,
      sortOrder: page.layout.length,
    };
    setPage({ ...page, layout: [...page.layout, newBlock] });
    setDirty(true);
    setExpandedBlock(newBlock.id);
    setShowAddMenu(false);
  };

  const removeBlock = (blockId: string) => {
    if (!page) return;
    setPage({ ...page, layout: page.layout.filter((b) => b.id !== blockId) });
    setDirty(true);
    if (expandedBlock === blockId) setExpandedBlock(null);
  };

  const moveBlock = (index: number, direction: "up" | "down") => {
    if (!page) return;
    const blocks = [...page.layout];
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= blocks.length) return;
    [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
    setPage({ ...page, layout: blocks });
    setDirty(true);
  };

  const toggleBlock = (blockId: string) => {
    if (!page) return;
    const blocks = page.layout.map((b) =>
      b.id === blockId ? { ...b, enabled: !b.enabled } : b
    );
    setPage({ ...page, layout: blocks });
    setDirty(true);
  };

  const updateBlockSettings = (blockId: string, settings: Record<string, unknown>) => {
    if (!page) return;
    const blocks = page.layout.map((b) =>
      b.id === blockId ? { ...b, settings } : b
    );
    setPage({ ...page, layout: blocks });
    setDirty(true);
  };

  const blockDef = (type: string) => BLOCK_REGISTRY[type as BlockType];

  if (loading || !page) {
    return (
      <div className="flex h-60 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/admin/cms")} className="p-1.5 rounded-lg hover:bg-zinc-800 transition-colors">
            <ArrowLeft className="h-5 w-5 text-zinc-400" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-100">{page.title}</h1>
              <span className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                page.isPublished ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"
              )}>
                {page.isPublished ? "Published" : "Draft"}
              </span>
            </div>
            <p className="text-xs text-zinc-500">/{page.slug}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={handleSaveLayout} disabled={saving || !dirty} className="gap-1.5">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button onClick={handlePublish} className="gap-1.5">
            <Send className="h-4 w-4" />
            Publish
          </Button>
        </div>
      </div>

      {/* Meta fields */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 shadow-sm">
          <label className="text-xs font-medium text-zinc-400">Title</label>
          <input
            type="text"
            defaultValue={page.title}
            onBlur={(e) => { if (e.target.value !== page.title) updateMeta("title", e.target.value); }}
            className="mt-1 w-full h-9 rounded-lg border border-zinc-800 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 shadow-sm">
          <label className="text-xs font-medium text-zinc-400">Slug</label>
          <input
            type="text"
            defaultValue={page.slug}
            onBlur={(e) => { if (e.target.value !== page.slug) updateMeta("slug", e.target.value); }}
            className="mt-1 w-full h-9 rounded-lg border border-zinc-800 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
      </div>

      {/* SEO Section */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 shadow-sm">
        <button
          onClick={() => setSeoOpen(!seoOpen)}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-zinc-400 hover:text-zinc-100"
        >
          <span>SEO Settings</span>
          {seoOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {seoOpen && (
          <div className="border-t border-zinc-800 px-4 py-3 space-y-3">
            <div>
              <label className="text-xs font-medium text-zinc-400">SEO Title</label>
              <input
                type="text"
                defaultValue={page.seoTitle ?? ""}
                onBlur={(e) => { if (e.target.value !== (page.seoTitle ?? "")) updateMeta("seoTitle", e.target.value); }}
                className="mt-1 w-full h-9 rounded-lg border border-zinc-800 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400">SEO Description</label>
              <textarea
                defaultValue={page.seoDescription ?? ""}
                onBlur={(e) => { if (e.target.value !== (page.seoDescription ?? "")) updateMeta("seoDescription", e.target.value); }}
                rows={2}
                className="mt-1 w-full rounded-lg border border-zinc-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400">SEO Image URL</label>
              <input
                type="text"
                defaultValue={page.seoImage ?? ""}
                onBlur={(e) => { if (e.target.value !== (page.seoImage ?? "")) updateMeta("seoImage", e.target.value); }}
                className="mt-1 w-full h-9 rounded-lg border border-zinc-800 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>
        )}
      </div>

      {/* Blocks Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">Layout Blocks ({page.layout.length})</h2>
          <div className="relative">
            <Button onClick={() => setShowAddMenu(!showAddMenu)} size="sm" className="gap-1">
              <Plus className="h-3.5 w-3.5" />
              Add Block
            </Button>

            {showAddMenu && (
              <div className="absolute right-0 top-full mt-1 z-50 w-72 rounded-xl border border-zinc-800 bg-zinc-900/60 shadow-xl">
                <div className="p-2 border-b border-zinc-800">
                  <div className="flex gap-1 flex-wrap">
                    <button
                      onClick={() => setAddCategory("all")}
                      className={cn("px-2 py-1 text-[10px] font-medium rounded-md transition-colors", addCategory === "all" ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-800")}
                    >All</button>
                    {BLOCK_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setAddCategory(cat.id)}
                        className={cn("px-2 py-1 text-[10px] font-medium rounded-md transition-colors", addCategory === cat.id ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-800")}
                      >{cat.label}</button>
                    ))}
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto p-1">
                  {Object.entries(BLOCK_REGISTRY)
                    .filter(([_, def]) => addCategory === "all" || def.category === addCategory)
                    .map(([type, def]) => (
                      <button
                        key={type}
                        onClick={() => addBlock(type)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-zinc-800/50 transition-colors"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-800">
                          <def.icon className="h-3.5 w-3.5 text-zinc-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-100">{def.label}</p>
                          <p className="text-[10px] text-zinc-400 truncate">{def.description}</p>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {page.layout.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-12 text-center">
            <Layout className="h-8 w-8 text-zinc-300" />
            <p className="mt-2 text-sm text-zinc-500">No blocks yet</p>
            <p className="text-xs text-zinc-400">Add blocks to build your page layout</p>
          </div>
        ) : (
          <div className="space-y-2">
            {page.layout.map((block, index) => {
              const def = blockDef(block.blockType);
              const isExpanded = expandedBlock === block.id;
              const Icon = def?.icon || Layout;

              return (
                <div
                  key={block.id}
                  className={cn(
                    "rounded-xl border border-zinc-800 bg-zinc-900/60 shadow-sm transition-all",
                    !block.enabled && "opacity-50",
                  )}
                >
                  {/* Block Header */}
                  <div className="flex items-center gap-2 px-3 py-2.5">
                    <GripVertical className="h-4 w-4 text-zinc-300 shrink-0 cursor-grab" />
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-800 shrink-0">
                      <Icon className="h-3.5 w-3.5 text-zinc-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-100 truncate">
                        {def?.label || block.blockType}
                      </p>
                      <p className="text-[10px] text-zinc-400">Position {index + 1}</p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => moveBlock(index, "up")}
                        disabled={index === 0}
                        className="p-1 rounded-md text-zinc-400 hover:text-zinc-400 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => moveBlock(index, "down")}
                        disabled={index === page.layout.length - 1}
                        className="p-1 rounded-md text-zinc-400 hover:text-zinc-400 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => toggleBlock(block.id)}
                        className="p-1 rounded-md text-zinc-400 hover:text-zinc-400 hover:bg-zinc-800"
                        title={block.enabled ? "Disable" : "Enable"}
                      >
                        {block.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => setExpandedBlock(isExpanded ? null : block.id)}
                        className="p-1 rounded-md text-zinc-400 hover:text-zinc-400 hover:bg-zinc-800"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => removeBlock(block.id)}
                        className="p-1 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Block Settings (JSON Editor) */}
                  {isExpanded && (
                    <div className="border-t border-zinc-800 px-3 py-3">
                      <label className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Settings (JSON)</label>
                      <textarea
                        defaultValue={JSON.stringify(block.settings, null, 2)}
                        onBlur={(e) => {
                          try {
                            const parsed = JSON.parse(e.target.value);
                            updateBlockSettings(block.id, parsed);
                          } catch {
                            toast.error("Invalid JSON in settings");
                          }
                        }}
                        rows={6}
                        className="mt-1 w-full rounded-lg border border-zinc-800 px-3 py-2 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                      <div className="mt-1.5 flex items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                          <input
                            type="checkbox"
                            checked={block.showOnDesktop}
                            onChange={() => {
                              const blocks = page.layout.map((b) =>
                                b.id === block.id ? { ...b, showOnDesktop: !b.showOnDesktop } : b
                              );
                              setPage({ ...page, layout: blocks });
                              setDirty(true);
                            }}
                          />
                          Desktop
                        </label>
                        <label className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                          <input
                            type="checkbox"
                            checked={block.showOnMobile}
                            onChange={() => {
                              const blocks = page.layout.map((b) =>
                                b.id === block.id ? { ...b, showOnMobile: !b.showOnMobile } : b
                              );
                              setPage({ ...page, layout: blocks });
                              setDirty(true);
                            }}
                          />
                          Mobile
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
