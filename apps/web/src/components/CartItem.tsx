import { Minus, Plus, Trash2, AlertTriangle } from "lucide-react";
import type { CartItem as Item } from "@/types";
import { formatCurrency, cn } from "@/lib/utils";

export function CartItem({ item, onPlus, onMinus, onRemove }: { item: Item; onPlus: () => void; onMinus: () => void; onRemove: () => void }) {
  return (
    <div className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:shadow-md">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100 sm:h-24 sm:w-24">
        {item.image ? (
          <img src={item.image} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-zinc-900 sm:text-sm">{item.name}</p>
            <span className="shrink-0 text-[13px] font-bold text-zinc-900 tabular-nums sm:text-sm">{formatCurrency(item.price * item.qty)}</span>
          </div>
          {item.variantName && (
            <p className="mt-0.5 text-[11px] text-zinc-400">{item.variantName}</p>
          )}
          <p className="mt-1 text-[13px] font-bold text-zinc-900">{formatCurrency(item.price)}</p>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
            <button
              type="button"
              onClick={onMinus}
              className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white hover:text-zinc-900"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3 w-3" strokeWidth={2.5} />
            </button>
            <span className="w-5 text-center text-[12px] font-semibold tabular-nums text-zinc-900 sm:w-7">{item.qty}</span>
            <button
              type="button"
              onClick={onPlus}
              className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white hover:text-zinc-900"
              aria-label="Increase quantity"
            >
              <Plus className="h-3 w-3" strokeWidth={2.5} />
            </button>
          </div>
          <button
            type="button"
            onClick={onRemove}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-red-50 hover:text-red-500"
            aria-label="Remove item"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}