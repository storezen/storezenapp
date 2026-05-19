import { Router, type Request, type Response } from "express";
import multer from "multer";
import path from "node:path";
import os from "node:os";
import { writeFile, unlink } from "node:fs/promises";
import { authenticate } from "../middlewares/authenticate.js";
import { uploadImage, deleteImage } from "../lib/cloudinary.js";
import { createMediaEntry, getMediaByStore, deleteMedia, bulkDeleteMedia, getMediaById } from "../repositories/media.repository.js";
import { logger } from "../lib/logger.js";

const upload = multer({
  dest: path.join(os.tmpdir(), "storezen-uploads"),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP, GIF, and AVIF images are allowed"));
    }
  },
});

const router = Router();

router.post("/upload", authenticate, upload.single("file"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }
    if (!req.user?.storeId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await uploadImage(req.file.path, {
      folder: `storezen/${req.user.storeId}`,
    });

    try {
      await unlink(req.file.path);
    } catch {
      // ignore
    }

    const entry = await createMediaEntry({
      storeId: req.user.storeId,
      userId: req.user.id,
      url: result.url,
      publicId: result.publicId,
      filename: req.file.originalname,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      width: result.width,
      height: result.height,
      folder: `storezen/${req.user.storeId}`,
    });

    return res.json({ id: entry.id, url: result.url, publicId: result.publicId });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Upload failed";
    logger.error({ err: error }, "Media upload failed");
    return res.status(500).json({ error: msg });
  }
});

router.get("/", authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user?.storeId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const search = req.query.search as string | undefined;
    const result = await getMediaByStore(req.user.storeId, { page, limit, search });
    return res.json({ ...result, page, limit });
  } catch (err) {
    logger.error({ err }, "Failed to list media");
    return res.status(500).json({ error: "Failed to list media" });
  }
});

router.delete("/:id", authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user?.storeId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { id } = req.params;
    const entry = await getMediaById(id);
    if (!entry) {
      res.status(404).json({ error: "Media not found" });
      return;
    }
    if (entry.storeId !== req.user.storeId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    if (entry.publicId) {
      try { await deleteImage(entry.publicId); } catch { /* ignore */ }
    }
    await deleteMedia(id, req.user.storeId);
    return res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete media");
    return res.status(500).json({ error: "Failed to delete media" });
  }
});

router.post("/bulk-delete", authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user?.storeId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { ids } = req.body as { ids?: string[] };
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: "ids array required" });
      return;
    }
    await bulkDeleteMedia(ids, req.user.storeId);
    return res.json({ deleted: ids.length });
  } catch (err) {
    logger.error({ err }, "Failed to bulk delete media");
    return res.status(500).json({ error: "Failed to delete media" });
  }
});

export default router;