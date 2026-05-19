import { Router } from "express";
import { db, pool, storesTable } from "../db";
import { eq } from "drizzle-orm";
import { randomUUID, randomBytes } from "node:crypto";

const router = Router();

async function getStoreDeliverySettings(storeId: string) {
  const [store] = await db.select({ deliverySettings: storesTable.deliverySettings }).from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
  return (store?.deliverySettings as Record<string, unknown>) ?? {};
}

async function saveStoreDeliverySettings(storeId: string, settings: Record<string, unknown>) {
  await pool.query(
    `UPDATE stores SET delivery_settings = $1 WHERE id = $2 RETURNING *`,
    [JSON.stringify(settings), storeId]
  );
}

// ── API Keys ──────────────────────────────────────────────────────────────────

router.get("/api-keys", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const settings = await getStoreDeliverySettings(storeId);
    const keys = (settings.apiKeys as any[]) ?? [];
    return res.json({ keys: keys.map((k) => ({ id: k.id, name: k.name, scopes: k.scopes, createdAt: k.createdAt, lastUsed: k.lastUsed, prefix: k.key?.slice(0, 8) + "..." })) });
  } catch { return res.status(500).json({ error: "Failed to list API keys" }); }
});

router.post("/api-keys", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const { name, scopes } = req.body as { name?: string; scopes?: string[] };
    if (!name) return res.status(400).json({ error: "Name required" });

    const settings = await getStoreDeliverySettings(storeId);
    const keys = (settings.apiKeys as any[]) ?? [];
    const id = randomUUID();
    const key = `sk_${randomBytes(24).toString("hex")}`;

    keys.push({ id, name, key, scopes: scopes ?? [], createdAt: new Date().toISOString(), lastUsed: null });
    await saveStoreDeliverySettings(storeId, { ...settings, apiKeys: keys });

    return res.status(201).json({ id, name, key, scopes: scopes ?? [] });
  } catch { return res.status(500).json({ error: "Failed to create API key" }); }
});

router.delete("/api-keys/:id", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const settings = await getStoreDeliverySettings(storeId);
    const keys = (settings.apiKeys as any[]) ?? [];
    settings.apiKeys = keys.filter((k: any) => k.id !== req.params.id);
    await saveStoreDeliverySettings(storeId, settings);
    return res.json({ ok: true });
  } catch { return res.status(500).json({ error: "Failed to delete API key" }); }
});

// ── Webhooks ──────────────────────────────────────────────────────────────────

router.get("/webhooks", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const settings = await getStoreDeliverySettings(storeId);
    return res.json({ webhooks: (settings.webhooks as any[]) ?? [] });
  } catch { return res.status(500).json({ error: "Failed to list webhooks" }); }
});

router.post("/webhooks", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const { url, events } = req.body as { url?: string; events?: string[] };
    if (!url || !events?.length) return res.status(400).json({ error: "URL and events required" });

    try { new URL(url); } catch { return res.status(400).json({ error: "Invalid URL" }); }

    const validEvents = ["order.created", "order.confirmed", "order.shipped", "order.delivered", "order.cancelled", "product.created", "product.updated"];
    const invalid = events.filter((e) => !validEvents.includes(e));
    if (invalid.length) return res.status(400).json({ error: `Invalid events: ${invalid.join(", ")}` });

    const settings = await getStoreDeliverySettings(storeId);
    const webhooks = (settings.webhooks as any[]) ?? [];
    const id = randomUUID();
    webhooks.push({ id, url, events, active: true, createdAt: new Date().toISOString() });
    await saveStoreDeliverySettings(storeId, { ...settings, webhooks });
    return res.status(201).json({ id, url, events, active: true });
  } catch { return res.status(500).json({ error: "Failed to create webhook" }); }
});

router.put("/webhooks/:id", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const { url, events, active } = req.body as { url?: string; events?: string[]; active?: boolean };

    const settings = await getStoreDeliverySettings(storeId);
    const webhooks = (settings.webhooks as any[]) ?? [];
    const idx = webhooks.findIndex((w: any) => w.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Webhook not found" });

    if (url) {
      try { new URL(url); webhooks[idx].url = url; } catch { return res.status(400).json({ error: "Invalid URL" }); }
    }
    if (events) webhooks[idx].events = events;
    if (active !== undefined) webhooks[idx].active = active;
    await saveStoreDeliverySettings(storeId, { ...settings, webhooks });
    return res.json(webhooks[idx]);
  } catch { return res.status(500).json({ error: "Failed to update webhook" }); }
});

router.delete("/webhooks/:id", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const settings = await getStoreDeliverySettings(storeId);
    const webhooks = (settings.webhooks as any[]) ?? [];
    settings.webhooks = webhooks.filter((w: any) => w.id !== req.params.id);
    await saveStoreDeliverySettings(storeId, settings);
    return res.json({ ok: true });
  } catch { return res.status(500).json({ error: "Failed to delete webhook" }); }
});

export default router;
