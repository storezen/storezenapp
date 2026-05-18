"use client";

import { useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";

type EventType = "page_view" | "product_view" | "add_to_cart" | "begin_checkout" | "purchase";

const SESSION_KEY = "analytics_session";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

function getOrCreateSession(): string {
  if (typeof window === "undefined") return "";
  let s = localStorage.getItem(SESSION_KEY);
  if (!s) {
    s = "s_" + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
    localStorage.setItem(SESSION_KEY, s);
  }
  return s;
}

// ── Batched queue ──
interface QueuedEvent {
  storeId: string;
  sessionId: string;
  eventType: EventType;
  productId?: string;
  orderId?: string;
  url?: string;
  referrer?: string;
  metadata?: Record<string, unknown>;
}

let queue: QueuedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let storeIdCache = "";

export function setStoreId(id: string) {
  storeIdCache = id;
}

function send() {
  const batch = queue.splice(0, queue.length);
  if (batch.length === 0) return;
  const body = JSON.stringify({ events: batch });
  // Use sendBeacon if available (works on page unload too)
  if (navigator.sendBeacon) {
    navigator.sendBeacon(`${API_URL}/api/events/batch`, body);
  } else {
    fetch(`${API_URL}/api/events/batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    }).catch(() => {});
  }
}

function schedule() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    send();
  }, 5000);
}

// ── Debounce map ──
const debounceMap = new Map<string, number>();
const DEBOUNCE = 2000;

function enqueue(eventType: EventType, opts: { productId?: string; orderId?: string; metadata?: Record<string, unknown> } = {}) {
  if (typeof window === "undefined") return;
  if (!storeIdCache) return;

  const key = `${eventType}_${opts.productId || ""}_${opts.orderId || ""}`;
  const now = Date.now();
  const last = debounceMap.get(key) || 0;
  if (now - last < DEBOUNCE) return;
  debounceMap.set(key, now);

  queue.push({
    storeId: storeIdCache,
    sessionId: getOrCreateSession(),
    eventType,
    productId: opts.productId,
    orderId: opts.orderId,
    url: window.location.href.slice(0, 1000),
    referrer: document.referrer.slice(0, 500) || undefined,
    metadata: opts.metadata,
  });

  schedule();
}

// Flush on page unload
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", send);
}

// ── Hooks ──

export function usePageViewTracker() {
  const pathname = usePathname();
  const lastRef = useRef(pathname);
  useEffect(() => {
    if (pathname !== lastRef.current) {
      lastRef.current = pathname;
      enqueue("page_view");
    }
  }, [pathname]);
}

export function useProductViewTracker(productId?: string) {
  useEffect(() => {
    if (productId) enqueue("product_view", { productId });
  }, [productId]);
}

export function useAddToCartTracker() {
  return useCallback((productId: string, amount?: number) => {
    enqueue("add_to_cart", { productId, metadata: { amount } });
  }, []);
}

export function useCheckoutTracker() {
  return useCallback((orderId?: string, amount?: number) => {
    enqueue("begin_checkout", { orderId, metadata: { amount } });
  }, []);
}

export function usePurchaseTracker() {
  return useCallback((orderId: string, amount: number) => {
    enqueue("purchase", { orderId, metadata: { amount } });
  }, []);
}

/** Call once in layout to replace old auto-tracker. */
export function useAutoEventTracker() {
  const pathname = usePathname();
  const lastRef = useRef(pathname);

  useEffect(() => {
    if (pathname !== lastRef.current) {
      lastRef.current = pathname;
      enqueue("page_view");
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname?.startsWith("/products/")) {
      const slug = pathname.split("/products/")[1];
      if (slug) enqueue("product_view", { productId: slug });
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/checkout") {
      enqueue("begin_checkout");
    }
  }, [pathname]);
}
