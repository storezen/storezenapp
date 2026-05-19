"use client";

import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  urls: string[];
  onChange: (urls: string[]) => void;
  className?: string;
};

function MediaItem({ u, i, dragI, onDrop, onDragStart, onRemove }: {
  u: string;
  i: number;
  dragI: number | null;
  onDrop: (from: number, to: number) => void;
  onDragStart: (i: number) => void;
  onRemove: (i: number) => void;
}) {
  const handleDragStart = useCallback(() => onDragStart(i), [i, onDragStart]);
  const handleDragOver = useCallback((e: React.DragEvent) => e.preventDefault(), []);
  const handleDrop = useCallback(() => {
    if (dragI === null) return;
    onDrop(dragI, i);
  }, [dragI, i, onDrop]);
  const handleRemove = useCallback(() => onRemove(i), [i, onRemove]);

  return (
    <li
      draggable
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="group relative aspect-[4/5] cursor-grab overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800/40 active:cursor-grabbing"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- admin only */}
      <img src={u} alt="" className="h-full w-full object-cover" />
      <button
        type="button"
        onClick={handleRemove}
        className="absolute right-1 top-1 rounded-md bg-zinc-900/90 px-1.5 text-[10px] font-bold text-rose-400 shadow opacity-0 transition group-hover:opacity-100"
      >
        ×
      </button>
      <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px] text-white">{i + 1}</span>
    </li>
  );
}

export function MediaUploader({ urls, onChange, className }: Props) {
  const [dragI, setDragI] = useState<number | null>(null);
  const [addUrl, setAddUrl] = useState("");

  const move = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      const next = [...urls];
      const [item] = next.splice(from, 1);
      if (item === undefined) return;
      next.splice(to, 0, item);
      onChange(next);
    },
    [urls, onChange],
  );

  const removeAt = useCallback((i: number) => {
    onChange(urls.filter((_, j) => j !== i));
  }, [urls, onChange]);

  const handleUrlChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setAddUrl(e.target.value), []);
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const u = addUrl.trim();
      if (u) {
        onChange([...urls, u]);
        setAddUrl("");
      }
    }
  }, [addUrl, onChange, urls]);
  const handleAddClick = useCallback(() => {
    const u = addUrl.trim();
    if (u) {
      onChange([...urls, u]);
      setAddUrl("");
    }
  }, [addUrl, onChange, urls]);

  const handleDragStart = useCallback((i: number) => setDragI(i), []);
  const handleDrop = useCallback((from: number, to: number) => {
    move(from, to);
    setDragI(null);
  }, [move]);

  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-[11px] text-zinc-400">
        Add image links (first = cover). Drag cards to change order. Your host or CDN returns HTTPS URLs.
      </p>
      <div className="flex flex-wrap gap-1.5">
        <input
          type="url"
          className="min-w-[200px] flex-1 rounded-md border border-zinc-800 bg-zinc-900/60 px-2 py-1.5 text-[12px] text-zinc-300 placeholder-zinc-500"
          placeholder="https://…"
          value={addUrl}
          onChange={handleUrlChange}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className="rounded-md bg-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-600"
          onClick={handleAddClick}
        >
          Add
        </button>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {urls.map((u, i) => (
          <MediaItem
            key={`${i}-${u.slice(0, 24)}`}
            u={u}
            i={i}
            dragI={dragI}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onRemove={removeAt}
          />
        ))}
      </ul>
    </div>
  );
}
