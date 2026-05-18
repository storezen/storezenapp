import { Router, type Request, type Response } from "express";
import multer from "multer";
import path from "node:path";
import os from "node:os";
import { writeFile, unlink } from "node:fs/promises";
import { authenticate } from "../middlewares/authenticate.js";
import { uploadImage } from "../lib/cloudinary.js";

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
      return res.status(400).json({ error: "No file provided" });
    }

    const result = await uploadImage(req.file.path, {
      folder: `storezen/${req.user?.storeId ?? "unknown"}`,
    });

    // Clean up temp file
    try {
      await unlink(req.file.path);
    } catch {
      // ignore cleanup failure
    }

    return res.json({ url: result.url, publicId: result.publicId });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Upload failed";
    return res.status(500).json({ error: msg });
  }
});

export default router;
