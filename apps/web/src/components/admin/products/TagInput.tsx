"use client";

import { useCallback, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  suggestions: string[];
  className?: string;
};

export function TagInput({ value, onChange, placeholder, suggestions, className }: Props) {
  const [open, setOpen] = useState(false);
  const listId = "tag-suggestions";
  const uniq = useMemo(() => [...new Set(suggestions.map((s) => s.trim()).filter(Boolean))].slice(0, 40), [suggestions]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value), [onChange]);
  const handleFocus = useCallback(() => setOpen(true), []);
  const handleBlur = useCallback(() => setOpen(false), []);

  return (
    <div className={cn("space-y-1", className)}>
      <input
        list={listId}
        className="w-full rounded-md border border-zinc-800 bg-zinc-900/60 px-2.5 py-1.5 text-[12px] text-zinc-300 placeholder-zinc-500"
        placeholder={placeholder ?? "e.g. smartwatch, gift, new"}
        value={value}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
      {open && uniq.length > 0 ? (
        <p className="text-[10px] text-zinc-500">Tip: pick a suggestion or type and separate with commas.</p>
      ) : null}
      <datalist id={listId}>
        {uniq.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}
