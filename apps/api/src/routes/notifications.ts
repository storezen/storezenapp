import { Router, type Request, type Response } from "express";
import { getNotifications, getUnreadCount, markNotificationRead, markAllRead } from "../services/notification.service";
import { getNotificationPreferences, upsertNotificationPreference } from "../services/notification-preferences.service";
import { logger } from "../lib/logger";

const router = Router();

// All routes require auth (applied at mount level in index.ts)

// List notifications
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const limit = Math.min(100, parseInt(req.query.limit as string) || 50);
    const offset = Math.max(0, parseInt(req.query.offset as string) || 0);
    const rows = await getNotifications(storeId, limit, offset);
    res.json({ notifications: rows });
  } catch (err) {
    logger.error({ err }, "GET /notifications error");
    res.status(500).json({ error: "Failed to get notifications" });
  }
});

// Unread count
router.get("/unread-count", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const count = await getUnreadCount(storeId);
    res.json({ count });
  } catch (err) {
    logger.error({ err }, "GET /notifications/unread-count error");
    res.status(500).json({ error: "Failed to get unread count" });
  }
});

// Mark single notification as read
router.patch("/:id/read", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    await markNotificationRead(req.params.id as string, storeId);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, id: req.params.id }, "PATCH /notifications/:id/read error");
    res.status(500).json({ error: "Failed to mark notification read" });
  }
});

// Mark all as read
router.post("/read-all", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    await markAllRead(storeId);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "POST /notifications/read-all error");
    res.status(500).json({ error: "Failed to mark all read" });
  }
});

// ── Notification Preferences ──

// Get all preferences for the store
router.get("/preferences", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const prefs = await getNotificationPreferences(storeId);
    res.json({ preferences: prefs });
  } catch (err) {
    logger.error({ err }, "GET /notifications/preferences error");
    res.status(500).json({ error: "Failed to get notification preferences" });
  }
});

// Update a preference
router.put("/preferences", async (req: Request, res: Response): Promise<void> => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) { res.status(400).json({ error: "Could not resolve store" }); return; }
    const { channel, eventType, enabled } = req.body;
    if (!channel || !eventType || typeof enabled !== "boolean") {
      res.status(400).json({ error: "channel, eventType and enabled are required" });
      return;
    }
    await upsertNotificationPreference(storeId, channel, eventType, enabled);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "PUT /notifications/preferences error");
    res.status(500).json({ error: "Failed to update notification preference" });
  }
});

export default router;
