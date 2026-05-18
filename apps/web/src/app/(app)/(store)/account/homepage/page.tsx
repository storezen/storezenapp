"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  GripVertical,
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  Save,
  Loader2,
  Smartphone,
  Monitor,
  Copy,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/notifications/toast-system";
import {
  getDefaultHomepageContent,
  type HomePageContentV1,
  type HomeBlock,
  type TestimonialItem,
  type StatKpiItem,
  type CtaLink,
  type BlogTeaserPost,
} from "@/lib/cms/homepage-block-types";
import {
  createHomeBlock,
  ADDABLE_SECTION_TYPES,
  SECTION_FACTORY_LABELS,
  removeBlockById,
  reorderBlocks,
  duplicateHomeBlock,
} from "@/lib/cms/homepage-block-factory";
import { cn } from "@/lib/utils";

type AddableSectionType = (typeof ADDABLE_SECTION_TYPES)[number];

/* ── Block type config ── */

const BLOCK_META: Record<string, { icon: string; label: string; category: "primary" | "content" | "marketing" }> = {
  hero: { icon: "🎯", label: "Hero", category: "primary" },
  featured_products: { icon: "⭐", label: "Featured Products", category: "primary" },
  category_row: { icon: "📁", label: "Categories", category: "primary" },
  marketing_banner: { icon: "📢", label: "Banner", category: "primary" },
  testimonials: { icon: "💬", label: "Testimonials", category: "primary" },
  promo_strip: { icon: "🏷️", label: "Offers", category: "primary" },
  trust_badges: { icon: "🛡️", label: "Trust Badges", category: "content" },
  collection_showcase: { icon: "🏛️", label: "Collections", category: "content" },
  stats_kpi: { icon: "📊", label: "Stats", category: "content" },
  newsletter_signup: { icon: "📧", label: "Newsletter", category: "content" },
  activity_feed: { icon: "📋", label: "Activity Feed", category: "content" },
  blog_teaser: { icon: "📝", label: "Blog Links", category: "content" },
  rich_text: { icon: "📄", label: "Custom Text", category: "content" },
};

/* ── Main Page ── */

export default function HomepageBuilderPage() {
  const router = useRouter();
  const toast = useToast();
  const [content, setContent] = useState<HomePageContentV1 | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draftContent, setDraftContent] = useState<HomePageContentV1 | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [showPreview, setShowPreview] = useState(true);

  // Drag state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  useEffect(() => {
    authFetch("/stores/my/pages")
      .then((data) => {
        const d = data as { homeBlocks?: HomeBlock[] };
        if (d.homeBlocks?.length) {
          const c: HomePageContentV1 = { version: 1, blocks: d.homeBlocks };
          setContent(c);
          setDraftContent(c);
        } else {
          const def = getDefaultHomepageContent();
          setContent(def);
          setDraftContent(def);
        }
      })
      .catch(() => {
        const def = getDefaultHomepageContent();
        setContent(def);
        setDraftContent(def);
      })
      .finally(() => setLoading(false));
  }, []);

  /* ── Block CRUD ── */

  const updateBlock = useCallback((blockId: string, patch: Partial<HomeBlock>) => {
    setDraftContent((prev) => {
      if (!prev) return prev;
      return { ...prev, blocks: prev.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } as HomeBlock : b)) };
    });
  }, []);

  function updateSettings(blockId: string, path: string, value: unknown) {
    setDraftContent((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        blocks: prev.blocks.map((b) => {
          if (b.id !== blockId) return b;
          const keys = path.split(".");
          const settings = { ...b.settings };
          let current = settings as Record<string, unknown>;
          for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]] || typeof current[keys[i]] !== "object") current[keys[i]] = {};
            current[keys[i]] = { ...(current[keys[i]] as Record<string, unknown>) };
            current = current[keys[i]] as Record<string, unknown>;
          }
          current[keys[keys.length - 1]] = value;
          return { ...b, settings } as HomeBlock;
        }),
      };
    });
  }

  function addBlock(type: AddableSectionType) {
    const block = createHomeBlock(type);
    setDraftContent((prev) => (prev ? { ...prev, blocks: [...prev.blocks, block] } : prev));
    setExpandedId(block.id);
    setShowAddPicker(false);
  }

  function removeBlock(id: string) {
    setDraftContent((prev) => (prev ? removeBlockById(prev, id) : prev));
    if (expandedId === id) setExpandedId(null);
  }

  function duplicateBlock(id: string) {
    setDraftContent((prev) => {
      if (!prev) return prev;
      const block = prev.blocks.find((b) => b.id === id);
      if (!block) return prev;
      const clone = duplicateHomeBlock(block);
      const idx = prev.blocks.findIndex((b) => b.id === id);
      const blocks = [...prev.blocks];
      blocks.splice(idx + 1, 0, clone);
      return { ...prev, blocks };
    });
  }

  /* ── Drag and drop ── */

  function handleDragStart(index: number) {
    setDragIndex(index);
    setDropIndex(null);
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;

    // If dragging below mid-point, drop after this card; otherwise before
    const target = e.clientY > midY ? index + 1 : index;
    setDropIndex(target);
  }

  function handleDragLeave() {
    // Don't clear immediately — let onDragEnter on next card handle it
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (dragIndex === null || dropIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      setDropIndex(null);
      return;
    }

    const from = dragIndex;
    let to = dropIndex;
    if (from < to) to -= 1;

    setDraftContent((prev) => (prev ? reorderBlocks(prev, from, to) : prev));
    setDragIndex(null);
    setDropIndex(null);
  }

  function handleDragEnd() {
    setDragIndex(null);
    setDropIndex(null);
  }

  /* ── Save ── */

  async function handleSave() {
    if (!draftContent) return;
    setSaving(true);
    try {
      await authFetch("/stores/my/pages", {
        method: "PUT",
        body: JSON.stringify({ homeBlocks: draftContent.blocks }),
      });
      setContent(JSON.parse(JSON.stringify(draftContent)) as HomePageContentV1);
      toast.success("Homepage saved");
    } catch {
      toast.error("Failed to save homepage");
    } finally {
      setSaving(false);
    }
  }

  /* ── Loading ── */

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <div className="h-6 w-40 bg-zinc-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-zinc-100 rounded-xl animate-pulse" />)}
          </div>
          <div className="h-96 bg-zinc-100 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const blocks = draftContent?.blocks ?? [];

  return (
    <div className="max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Homepage Builder</h1>
          <p className="text-xs text-zinc-500">{blocks.length} section{blocks.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors lg:hidden",
              showPreview ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600"
            )}
          >
            {showPreview ? "Editor" : "Preview"}
          </button>
          <div className="hidden lg:flex items-center gap-1 bg-zinc-100 rounded-lg p-0.5">
            <button
              onClick={() => setPreviewMode("desktop")}
              className={cn("p-1.5 rounded-md", previewMode === "desktop" ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500")}
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPreviewMode("mobile")}
              className={cn("p-1.5 rounded-md", previewMode === "mobile" ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500")}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Saving</>
            ) : (
              <><Save className="h-4 w-4 mr-1" /> Save</>
            )}
          </Button>
        </div>
      </div>

      {/* ── Split Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4" style={{ minHeight: "calc(100vh - 180px)" }}>
        {/* Editor Panel (3/5) */}
        <div className={cn("lg:col-span-3 space-y-3 overflow-y-auto pr-1", !showPreview && "lg:col-span-5")}>
          {blocks.map((block, index) => (
            <BlockCard
              key={block.id}
              block={block}
              index={index}
              isExpanded={expandedId === block.id}
              isDragging={dragIndex === index}
              dropBefore={dropIndex !== null && index < (dropIndex ?? 0)}
              dropAfter={dropIndex !== null && index >= (dropIndex ?? 0)}
              total={blocks.length}
              onToggleExpand={() => setExpandedId(expandedId === block.id ? null : block.id)}
              onToggleVisibility={() => updateBlock(block.id, { enabled: !block.enabled })}
              onRemove={() => removeBlock(block.id)}
              onDuplicate={() => duplicateBlock(block.id)}
              onMoveUp={() => setDraftContent((prev) => prev ? reorderBlocks(prev, index, index - 1) : prev)}
              onMoveDown={() => setDraftContent((prev) => prev ? reorderBlocks(prev, index, index + 1) : prev)}
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
              onSettingsChange={(path, value) => updateSettings(block.id, path, value)}
            />
          ))}

          {/* Add block */}
          {showAddPicker ? (
            <div className="bg-white rounded-xl border border-zinc-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-zinc-900">Add Section</p>
                <button onClick={() => setShowAddPicker(false)} className="text-xs text-zinc-500 hover:text-zinc-700">Cancel</button>
              </div>

              <p className="text-[11px] font-semibold uppercase text-zinc-400 mb-2 tracking-wide">Storefront</p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {ADDABLE_SECTION_TYPES.filter((t) => BLOCK_META[t]?.category === "primary").map((t) => (
                  <button key={t} onClick={() => addBlock(t)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 hover:border-emerald-300 hover:bg-emerald-50 text-left transition-colors"
                  >
                    <span className="text-lg">{BLOCK_META[t]?.icon}</span>
                    <span className="text-xs font-medium text-zinc-700">{BLOCK_META[t]?.label || t}</span>
                  </button>
                ))}
              </div>

              <p className="text-[11px] font-semibold uppercase text-zinc-400 mb-2 tracking-wide">More</p>
              <div className="grid grid-cols-2 gap-2">
                {ADDABLE_SECTION_TYPES.filter((t) => BLOCK_META[t]?.category !== "primary").map((t) => (
                  <button key={t} onClick={() => addBlock(t)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-left transition-colors"
                  >
                    <span className="text-lg">{BLOCK_META[t]?.icon}</span>
                    <span className="text-xs font-medium text-zinc-700">{BLOCK_META[t]?.label || t}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAddPicker(true)}
              className="w-full py-3 rounded-xl border-2 border-dashed border-zinc-200 text-sm text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add section
            </button>
          )}
        </div>

        {/* Preview Panel (2/5) */}
        {showPreview && (
          <div className="hidden lg:block lg:col-span-2">
            <div className="sticky top-0 bg-zinc-50 rounded-xl border border-zinc-200 overflow-hidden" style={{ maxHeight: "calc(100vh - 180px)" }}>
              <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-zinc-200">
                <p className="text-xs font-medium text-zinc-500">Live Preview</p>
                <div className="flex items-center gap-1 bg-zinc-100 rounded-md p-0.5">
                  <button
                    onClick={() => setPreviewMode("desktop")}
                    className={cn("p-1 rounded text-zinc-500", previewMode === "desktop" && "bg-white shadow-sm text-zinc-900")}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setPreviewMode("mobile")}
                    className={cn("p-1 rounded text-zinc-500", previewMode === "mobile" && "bg-white shadow-sm text-zinc-900")}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
                <div className={cn(
                  "mx-auto bg-white",
                  previewMode === "mobile" ? "w-[375px]" : "w-full"
                )}>
                  <div className="space-y-0">
                    {blocks.filter((b) => b.enabled).map((block) => (
                      <LiveBlockPreview key={block.id} block={block} />
                    ))}
                  </div>
                  {blocks.filter((b) => b.enabled).length === 0 && (
                    <div className="flex items-center justify-center h-48 text-sm text-zinc-400">
                      No visible sections
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Block Card (draggable) ── */

function BlockCard({
  block, index, isExpanded, isDragging, dropBefore, dropAfter, total,
  onToggleExpand, onToggleVisibility, onRemove, onDuplicate,
  onMoveUp, onMoveDown,
  onDragStart, onDragOver, onDrop, onDragEnd,
  onSettingsChange,
}: {
  block: HomeBlock;
  index: number;
  isExpanded: boolean;
  isDragging: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
  total: number;
  onToggleExpand: () => void;
  onToggleVisibility: () => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onSettingsChange: (path: string, value: unknown) => void;
}) {
  const meta = BLOCK_META[block.type] ?? { icon: "📦", label: block.type, category: "content" };

  return (
    <div className="relative">
      {/* Drop indicator line */}
      {dropBefore && (
        <div className="absolute -top-0.5 left-0 right-0 z-10 flex items-center gap-2">
          <div className="h-0.5 flex-1 bg-emerald-500 rounded-full" />
          <div className="w-2 h-2 bg-emerald-500 rounded-full" />
          <div className="h-0.5 flex-1 bg-emerald-500 rounded-full" />
        </div>
      )}

      <div
        draggable
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        className={cn(
          "bg-white rounded-xl border transition-all",
          isDragging
            ? "border-emerald-400 shadow-lg shadow-emerald-200/30 opacity-60 scale-[1.02] rotate-[1deg]"
            : "border-zinc-200 hover:border-zinc-300",
          !block.enabled && "opacity-60",
          isExpanded && "border-zinc-300 shadow-sm"
        )}
      >
        {/* Card header */}
        <div className={cn(
          "flex items-center gap-2 px-3 py-2.5 cursor-grab active:cursor-grabbing select-none",
          isExpanded && "border-b border-zinc-100"
        )}>
          <GripVertical className="h-4 w-4 text-zinc-300 shrink-0" />
          <span className="text-base leading-none">{meta.icon}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-900 truncate">{meta.label}</p>
            <p className="text-[10px] text-zinc-400 truncate">
              {block.enabled ? "Visible" : "Hidden"}
              {block.type === "featured_products" && block.settings.limit && ` · ${block.settings.limit} products`}
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button onClick={onMoveUp} disabled={index === 0}
              className="p-1 text-zinc-300 hover:text-zinc-600 disabled:opacity-20 rounded"
            >
              <ChevronDown className="h-3.5 w-3.5 rotate-180" />
            </button>
            <button onClick={onMoveDown} disabled={index === total - 1}
              className="p-1 text-zinc-300 hover:text-zinc-600 disabled:opacity-20 rounded"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button onClick={onToggleVisibility}
              className={cn("p-1 rounded", block.enabled ? "text-emerald-600 hover:bg-emerald-50" : "text-zinc-300 hover:bg-zinc-100")}
            >
              {block.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
            <button onClick={onDuplicate}
              className="p-1 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-100 rounded"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button onClick={onRemove}
              className="p-1 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button onClick={onToggleExpand}
              className="p-1 text-zinc-400 hover:bg-zinc-100 rounded"
            >
              <ChevronDown className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-180")} />
            </button>
          </div>
        </div>

        {/* Expanded editor */}
        {isExpanded && (
          <div className="px-4 py-4 space-y-4">
            <BlockEditor block={block} onChange={onSettingsChange} />
          </div>
        )}
      </div>

      {/* Drop indicator after */}
      {dropAfter && (
        <div className="absolute -bottom-0.5 left-0 right-0 z-10 flex items-center gap-2">
          <div className="h-0.5 flex-1 bg-emerald-500 rounded-full" />
          <div className="w-2 h-2 bg-emerald-500 rounded-full" />
          <div className="h-0.5 flex-1 bg-emerald-500 rounded-full" />
        </div>
      )}
    </div>
  );
}

/* ── Live Preview (simplified block rendering) ── */

function LiveBlockPreview({ block }: { block: HomeBlock }) {
  const s = block.settings as Record<string, unknown>;

  switch (block.type) {
    case "hero":
      return (
        <div className="relative bg-gradient-to-br from-zinc-900 via-zinc-800 to-blue-900 text-white px-6 py-12 md:py-16">
          {Boolean(s.imageUrl) && (
            <div className="absolute inset-0 opacity-20 bg-cover bg-center" style={{ backgroundImage: `url(${String(s.imageUrl)})` }} />
          )}
          <div className="relative z-10 max-w-xl">
            {Boolean(s.badge) && (
              <span className="inline-block text-[10px] font-bold tracking-widest text-emerald-400 mb-3">● {String(s.badge)}</span>
            )}
            {Boolean(s.title) && <h2 className="text-2xl md:text-3xl font-bold leading-tight">{(s.title as string).split("\n").map((l, i) => <span key={i} className="block">{l}</span>)}</h2>}
            {Boolean(s.subtitle) && <p className="mt-3 text-sm text-white/80">{String(s.subtitle)}</p>}
            <div className="flex gap-3 mt-5">
              {Boolean(s.primaryCta) && (s.primaryCta as CtaLink).label && (
                <span className="px-5 py-2.5 bg-white text-zinc-900 text-sm font-bold rounded-lg inline-block">{String((s.primaryCta as CtaLink).label)}</span>
              )}
              {Boolean(s.secondaryCta) && (s.secondaryCta as CtaLink).label && (
                <span className="px-5 py-2.5 border border-white/30 text-white text-sm font-bold rounded-lg inline-block">{String((s.secondaryCta as CtaLink).label)}</span>
              )}
            </div>
          </div>
        </div>
      );

    case "featured_products":
      return (
        <div className="px-5 py-6">
          <div className="flex items-end justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-zinc-900">{String(s.title || "Featured Products")}</h3>
              {Boolean(s.subtitle) && <p className="text-xs text-zinc-500 mt-0.5">{String(s.subtitle)}</p>}
            </div>
            <span className="text-xs text-emerald-600 font-medium">View all →</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: Math.min((s.limit as number) || 4, 4) }).map((_, i) => (
              <div key={i} className="bg-zinc-50 rounded-xl p-3">
                <div className="aspect-square bg-zinc-200 rounded-lg mb-2" />
                <div className="h-3 bg-zinc-200 rounded w-3/4 mb-1" />
                <div className="h-4 bg-zinc-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      );

    case "category_row":
      return (
        <div className="px-5 py-6">
          <h3 className="text-lg font-bold text-zinc-900 mb-4">Categories</h3>
          <div className="grid grid-cols-4 gap-3">
            {["Electronics", "Fashion", "Home", "Beauty"].map((c) => (
              <div key={c} className="text-center">
                <div className="aspect-square bg-zinc-100 rounded-2xl mb-1.5 flex items-center justify-center text-2xl">
                  {c === "Electronics" ? "📱" : c === "Fashion" ? "👕" : c === "Home" ? "🏠" : "💄"}
                </div>
                <span className="text-[10px] font-medium text-zinc-600">{c}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case "marketing_banner": {
      const isDark = s.tone !== "light";
      return (
        <div className={cn("px-5 py-5", isDark ? "bg-zinc-900 text-white" : "bg-zinc-50")}>
          <div className="flex items-center gap-4">
            {Boolean(s.imageUrl) && (
              <div className="w-20 h-20 rounded-lg bg-cover bg-center shrink-0" style={{ backgroundImage: `url(${s.imageUrl})` }} />
            )}
            <div>
              {Boolean(s.eyebrow) && <p className={cn("text-[10px] font-bold tracking-wide", isDark ? "text-emerald-400" : "text-emerald-600")}>{String(s.eyebrow)}</p>}
              {Boolean(s.title) && <h3 className="text-base font-bold mt-0.5">{String(s.title)}</h3>}
              {Boolean(s.subtitle) && <p className="text-xs mt-0.5 opacity-70">{String(s.subtitle)}</p>}
              {Boolean(s.cta) && (s.cta as CtaLink).label && (
                <span className={cn("inline-block mt-2 text-xs font-semibold px-4 py-1.5 rounded-lg", isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white")}>
                  {String((s.cta as CtaLink).label)}
                </span>
              )}
            </div>
          </div>
        </div>
      );
    }

    case "testimonials": {
      const items = (s.items as TestimonialItem[]) ?? [];
      return (
        <div className="px-5 py-6">
          <h3 className="text-lg font-bold text-zinc-900 mb-4">{String(s.title || "Testimonials")}</h3>
          <div className="grid grid-cols-1 gap-3">
            {(items.length ? items : [{ quote: "Great quality!", name: "Customer", role: "Verified" }]).slice(0, 2).map((item, i) => (
              <div key={i} className="border border-zinc-200 rounded-xl p-4">
                <p className="text-sm text-zinc-700 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                <p className="text-xs font-semibold text-zinc-900 mt-2">
                  {item.name}
                  {item.role && <span className="font-normal text-zinc-500"> · {item.role}</span>}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "promo_strip": {
      const gradMap: Record<string, string> = {
        gradient_blue: "from-blue-900 to-blue-700",
        gradient_dark: "from-zinc-900 to-zinc-700",
        solid: "from-zinc-800 to-zinc-800",
      };
      const grad = gradMap[String(s.background)] ?? gradMap.gradient_blue;
      return (
        <div className={cn("px-5 py-8 bg-gradient-to-r text-white", grad)}>
          {Boolean(s.eyebrow) && <p className="text-[10px] font-bold tracking-widest text-emerald-400 mb-2">{String(s.eyebrow)}</p>}
          <h3 className="text-xl font-bold">{(s.title as string)?.split("\n").map((l, i) => <span key={i} className="block">{l}</span>)}</h3>
          {Boolean(s.subtitle) && <p className="text-sm text-white/80 mt-1">{String(s.subtitle)}</p>}
          {Boolean(s.cta) && (s.cta as CtaLink).label && (
            <span className="inline-block mt-4 bg-emerald-500 px-5 py-2 text-sm font-bold rounded-lg">{String((s.cta as CtaLink).label)}</span>
          )}
        </div>
      );
    }

    case "trust_badges":
      return (
        <div className="flex items-center justify-around px-5 py-4 bg-white border-y border-zinc-100">
          {["Free Delivery", "COD", "Easy Returns", "Support"].map((b) => (
            <div key={b} className="text-center">
              <p className="text-lg mb-0.5">{
                b === "Free Delivery" ? "🚚" : b === "COD" ? "💵" : b === "Easy Returns" ? "🔄" : "💬"
              }</p>
              <span className="text-[9px] font-medium text-zinc-500">{b}</span>
            </div>
          ))}
        </div>
      );

    case "collection_showcase":
      return (
        <div className="px-5 py-6">
          <h3 className="text-lg font-bold text-zinc-900 mb-4">{String(s.title || "Collections")}</h3>
          <div className="grid grid-cols-2 gap-3">
            {["New Arrivals", "Best Sellers"].map((c) => (
              <div key={c} className="bg-zinc-100 rounded-xl h-24 flex items-center justify-center">
                <span className="text-sm font-medium text-zinc-600">{c}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case "stats_kpi": {
      const items = (s.items as StatKpiItem[]) ?? [];
      return (
        <div className="px-5 py-6">
          {Boolean(s.title) && <h3 className="text-lg font-bold text-zinc-900 mb-4">{String(s.title)}</h3>}
          <div className="grid grid-cols-3 gap-3">
            {(items.length ? items : [{ label: "Customers", value: "10k+" }]).slice(0, 3).map((item, i) => (
              <div key={i} className="text-center">
                <p className="text-xl font-bold text-zinc-900">{item.value}</p>
                <p className="text-[10px] text-zinc-500">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "newsletter_signup":
      return (
        <div className="px-5 py-6 bg-zinc-50 border-y border-zinc-100">
          <h3 className="text-base font-bold text-zinc-900">{String(s.title || "Stay in the loop")}</h3>
          {Boolean(s.subtitle) && <p className="text-xs text-zinc-500 mt-1">{String(s.subtitle)}</p>}
          <div className="flex gap-2 mt-3">
            <div className="flex-1 h-9 bg-white border border-zinc-200 rounded-lg" />
            <div className="px-4 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg">Subscribe</div>
          </div>
        </div>
      );

    case "activity_feed": {
      const lines = (s.lines as string[]) ?? [];
      return (
        <div className="px-5 py-5">
          <h3 className="text-sm font-bold text-zinc-900 mb-3">{String(s.title || "Activity")}</h3>
          {(lines.length ? lines : ["No activity yet"]).slice(0, 3).map((l, i) => (
            <div key={i} className="flex gap-2 items-start py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <span className="text-xs text-zinc-600">{l}</span>
            </div>
          ))}
        </div>
      );
    }

    case "blog_teaser": {
      const posts = (s.posts as BlogTeaserPost[]) ?? [];
      return (
        <div className="px-5 py-5">
          {Boolean(s.title) && <h3 className="text-sm font-bold text-zinc-900 mb-3">{String(s.title)}</h3>}
          <div className="space-y-1">
            {(posts.length ? posts : [{ title: "Read more", href: "/" }]).slice(0, 3).map((p, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-zinc-100 last:border-0">
                <span className="text-xs text-zinc-700">{p.title}</span>
                <span className="text-xs text-zinc-400">→</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "rich_text":
      return (
        <div className="px-5 py-5">
          {Boolean(s.title) && <h3 className="text-sm font-bold text-zinc-900 mb-2">{String(s.title)}</h3>}
          {Boolean(s.body) && <p className="text-xs text-zinc-600 leading-relaxed whitespace-pre-wrap">{(s.body as string).slice(0, 200)}</p>}
        </div>
      );

    default:
      return (
        <div className="px-5 py-8 text-center text-sm text-zinc-400 border-b border-zinc-100">
          Block
        </div>
      );
  }
}

/* ── Block Editor (inline form) ── */

function BlockEditor({ block, onChange }: { block: HomeBlock; onChange: (path: string, value: unknown) => void }) {
  const s = block.settings as Record<string, unknown>;

  function renderField(path: string, label: string, type: "text" | "textarea" | "number" | "url" = "text", opts?: { placeholder?: string; rows?: number }) {
    const keys = path.split(".");
    let value: unknown = s;
    for (const k of keys) value = (value as Record<string, unknown>)?.[k];
    const strVal = String(value ?? "");

    return (
      <div key={path} className="space-y-1">
        <label className="text-xs font-medium text-zinc-500">{label}</label>
        {type === "textarea" ? (
          <Textarea value={strVal} onChange={(e) => onChange(path, e.target.value)}
            placeholder={opts?.placeholder} rows={opts?.rows ?? 3} className="text-sm" />
        ) : (
          <Input type={type === "number" ? "number" : "text"} value={strVal}
            onChange={(e) => onChange(path, type === "number" ? parseFloat(e.target.value) || 0 : e.target.value)}
            placeholder={opts?.placeholder} className="text-sm" />
        )}
      </div>
    );
  }

  function renderCta(path: string, label: string) {
    return (
      <div key={path} className="space-y-2 p-3 bg-zinc-50 rounded-lg">
        <p className="text-xs font-semibold text-zinc-600">{label}</p>
        <div className="grid grid-cols-2 gap-2">
          {renderField(`${path}.label`, "Text", "text", { placeholder: "Shop now" })}
          {renderField(`${path}.href`, "Link", "text", { placeholder: "/products" })}
        </div>
      </div>
    );
  }

  function renderArrayItem(path: string, label: string, fields: { key: string; label: string; type?: "text" | "textarea" }[]) {
    const items = (s[path] as Array<Record<string, unknown>>) ?? [];
    return (
      <div key={path} className="space-y-2">
        <p className="text-xs font-semibold text-zinc-600">{label}</p>
        {items.map((_, i) => (
          <div key={i} className="flex gap-2 items-start p-2 bg-zinc-50 rounded-lg">
            {fields.map((f) => (
              <div key={f.key} className="flex-1">
                {f.type === "textarea" ? (
                  <Textarea value={String((items[i]?.[f.key] as string) ?? "")}
                    onChange={(e) => onChange(`${path}.${i}.${f.key}`, e.target.value)}
                    placeholder={f.label} rows={2} className="text-xs" />
                ) : (
                  <Input value={String((items[i]?.[f.key] as string) ?? "")}
                    onChange={(e) => onChange(`${path}.${i}.${f.key}`, e.target.value)}
                    placeholder={f.label} className="text-xs" />
                )}
              </div>
            ))}
            <button onClick={() => onChange(path, items.filter((_, j) => j !== i))}
              className="p-1 text-red-400 hover:text-red-600 mt-1 shrink-0">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <button onClick={() => {
          const empty: Record<string, string> = {};
          fields.forEach((f) => { empty[f.key] = ""; });
          onChange(path, [...items, empty]);
        }} className="text-xs text-emerald-600 hover:text-emerald-700 font-medium">
          + Add {label.toLowerCase()}
        </button>
      </div>
    );
  }

  switch (block.type) {
    case "hero":
      return (
        <>
          {renderField("badge", "Badge", "text", { placeholder: "NEW ARRIVALS" })}
          {renderField("title", "Headline", "textarea", { placeholder: "Your headline here", rows: 2 })}
          {renderField("subtitle", "Subtitle", "textarea", { placeholder: "Supporting text", rows: 2 })}
          {renderField("imageUrl", "Background image URL", "url", { placeholder: "https://..." })}
          {renderCta("primaryCta", "Primary button")}
          {renderCta("secondaryCta", "Secondary button")}
        </>
      );
    case "featured_products":
      return (
        <>
          {renderField("title", "Section title", "text", { placeholder: "Featured Products" })}
          {renderField("subtitle", "Subtitle", "text", { placeholder: "Handpicked for you" })}
          {renderField("limit", "Products to show", "number", { placeholder: "4" })}
        </>
      );
    case "category_row":
      return <p className="text-xs text-zinc-500 italic px-1">Shows your product categories automatically</p>;
    case "trust_badges":
      return <p className="text-xs text-zinc-500 italic px-1">Shows trust badges (Free Delivery, COD, etc.)</p>;
    case "collection_showcase":
      return (
        <>
          {renderField("title", "Section title", "text", { placeholder: "Shop by collection" })}
          {renderField("subtitle", "Subtitle", "text", { placeholder: "Top picks" })}
        </>
      );
    case "promo_strip":
      return (
        <>
          {renderField("eyebrow", "Eyebrow", "text", { placeholder: "LIMITED TIME" })}
          {renderField("title", "Headline", "textarea", { placeholder: "Up to 50% OFF", rows: 2 })}
          {renderField("subtitle", "Subtitle", "text", { placeholder: "COD · Free delivery" })}
          {renderCta("cta", "Button")}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-500">Background</label>
            <select value={String(s.background ?? "gradient_blue")}
              onChange={(e) => onChange("background", e.target.value)}
              className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-600">
              <option value="gradient_blue">Blue gradient</option>
              <option value="gradient_dark">Dark gradient</option>
              <option value="solid">Solid</option>
            </select>
          </div>
        </>
      );
    case "marketing_banner":
      return (
        <>
          {renderField("eyebrow", "Eyebrow", "text", { placeholder: "FEATURED" })}
          {renderField("title", "Headline", "text", { placeholder: "Marketing message" })}
          {renderField("subtitle", "Subtitle", "text", { placeholder: "Optional subtitle" })}
          {renderField("imageUrl", "Image URL", "url", { placeholder: "https://..." })}
          {renderCta("cta", "Button")}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-500">Color tone</label>
            <select value={String(s.tone ?? "dark")}
              onChange={(e) => onChange("tone", e.target.value)}
              className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-600">
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </div>
        </>
      );
    case "testimonials":
      return (
        <>
          {renderField("title", "Section title", "text", { placeholder: "What customers say" })}
          {renderArrayItem("items", "Testimonials", [
            { key: "quote", label: "Quote", type: "textarea" },
            { key: "name", label: "Name" },
            { key: "role", label: "Role (optional)" },
          ])}
        </>
      );
    case "stats_kpi":
      return (
        <>
          {renderField("title", "Section title", "text", { placeholder: "Why shop with us" })}
          {renderArrayItem("items", "Stats", [
            { key: "label", label: "Label" },
            { key: "value", label: "Value" },
          ])}
        </>
      );
    case "newsletter_signup":
      return (
        <>
          {renderField("title", "Headline", "text", { placeholder: "Get deals in your inbox" })}
          {renderField("subtitle", "Subtitle", "text", { placeholder: "We never spam" })}
          {renderField("placeholder", "Input placeholder", "text", { placeholder: "you@email.com" })}
          {renderField("buttonLabel", "Button label", "text", { placeholder: "Subscribe" })}
        </>
      );
    case "activity_feed":
      return (
        <>
          {renderField("title", "Section title", "text", { placeholder: "Recent activity" })}
          {renderArrayItem("lines", "Activity lines", [{ key: "0", label: "Line" }])}
        </>
      );
    case "blog_teaser":
      return (
        <>
          {renderField("title", "Section title", "text", { placeholder: "From the journal" })}
          {renderField("subtitle", "Subtitle", "text", { placeholder: "Tips and guides" })}
          {renderArrayItem("posts", "Posts", [
            { key: "title", label: "Title" },
            { key: "href", label: "Link" },
          ])}
        </>
      );
    case "rich_text":
      return (
        <>
          {renderField("title", "Title", "text", { placeholder: "Custom message" })}
          {renderField("body", "Body text", "textarea", { placeholder: "Add your own copy here...", rows: 5 })}
        </>
      );
    default:
      return <p className="text-xs text-zinc-500 italic px-1">No settings for this block</p>;
  }
}
