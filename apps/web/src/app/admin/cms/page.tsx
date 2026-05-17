"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Layout,
  Plus,
  Search,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  RefreshCw,
  FileText,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/notifications/toast-system";

type CmsPageItem = {
  id: string;
  title: string;
  slug: string;
  kind: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

export default function CmsPagesPage() {
  const [pages, setPages] = useState<CmsPageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newKind, setNewKind] = useState("custom");
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  const loadPages = () => {
    setLoading(true);
    authFetch("/cms/pages")
      .then((r) => {
        const data = r as { pages?: CmsPageItem[] };
        setPages(data.pages ?? []);
      })
      .catch(() => {
        toast.error("Failed to load CMS pages");
        setPages([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadPages(); }, []);

  const filtered = pages.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreate = async () => {
    if (!newTitle.trim() || !newSlug.trim()) return;
    setCreating(true);
    try {
      await authFetch("/cms/pages", {
        method: "POST",
        body: JSON.stringify({ title: newTitle.trim(), slug: newSlug.trim(), kind: newKind }),
      });
      toast.success("Page created");
      setShowCreate(false);
      setNewTitle("");
      setNewSlug("");
      setNewKind("custom");
      loadPages();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create page");
    } finally {
      setCreating(false);
    }
  };

  const handleTogglePublish = async (page: CmsPageItem) => {
    try {
      if (page.isPublished) {
        await authFetch(`/cms/pages/${page.id}`, {
          method: "PATCH",
          body: JSON.stringify({ isPublished: false }),
        });
        toast.success("Page unpublished");
      } else {
        await authFetch(`/cms/pages/${page.id}/publish`, { method: "POST" });
        toast.success("Page published");
      }
      loadPages();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update page");
    }
  };

  const handleDelete = async (page: CmsPageItem) => {
    if (!confirm(`Delete "${page.title}"? This cannot be undone.`)) return;
    try {
      await authFetch(`/cms/pages/${page.id}`, { method: "DELETE" });
      toast.success("Page deleted");
      loadPages();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete page");
    }
  };

  const kindLabel = (kind: string) => {
    const labels: Record<string, string> = {
      homepage: "Homepage",
      landing: "Landing",
      campaign: "Campaign",
      blog: "Blog",
      policy: "Policy",
      influencer: "Influencer",
      custom: "Custom",
    };
    return labels[kind] || kind;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">CMS Pages</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Manage your storefront pages and layouts</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadPages} className="p-2 hover:bg-zinc-100 rounded-lg transition-colors">
            <RefreshCw className="h-4 w-4 text-zinc-600" />
          </button>
          <Button onClick={() => setShowCreate(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            New Page
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          placeholder="Search pages..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-10 rounded-xl border border-zinc-200 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        />
      </div>

      {/* Create Dialog */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowCreate(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-zinc-900">New CMS Page</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-600">Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (e.target.value) setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
                  }}
                  placeholder="Summer Sale"
                  className="mt-1 w-full h-10 rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600">Slug</label>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                  placeholder="summer-sale"
                  className="mt-1 w-full h-10 rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600">Page Kind</label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value)}
                  className="mt-1 w-full h-10 rounded-lg border border-zinc-200 px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="homepage">Homepage</option>
                  <option value="landing">Landing</option>
                  <option value="campaign">Campaign</option>
                  <option value="blog">Blog</option>
                  <option value="policy">Policy</option>
                  <option value="influencer">Influencer</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating || !newTitle.trim() || !newSlug.trim()}>
                {creating ? "Creating..." : "Create Page"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Pages List */}
      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 py-16 text-center">
          <FileText className="h-10 w-10 text-zinc-300" />
          <p className="mt-3 text-sm font-medium text-zinc-500">No CMS pages yet</p>
          <p className="mt-1 text-xs text-zinc-400">Create your first page to start building your storefront</p>
          <Button onClick={() => setShowCreate(true)} className="mt-4 gap-1.5">
            <Plus className="h-4 w-4" />
            Create Page
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200/80 bg-white shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Page</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Slug</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Kind</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500">Status</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {filtered.map((page) => (
                <tr key={page.id} className="hover:bg-zinc-50/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/cms/${page.id}`} className="font-medium text-zinc-900 hover:text-emerald-600 transition-colors">
                      {page.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-500">/{page.slug}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 uppercase tracking-wide">
                      {kindLabel(page.kind)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      page.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    )}>
                      {page.isPublished ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {page.isPublished ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/cms/${page.id}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
                        title="Edit"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleTogglePublish(page)}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
                        title={page.isPublished ? "Unpublish" : "Publish"}
                      >
                        {page.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(page)}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
