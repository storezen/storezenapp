import type { Request, Response } from "express";
import { z } from "zod";
import {
  listStoreCategories,
  renameStoreCategory,
  mergeStoreCategories,
  deleteStoreCategory,
} from "../services/categories.service.js";

function toSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? "";
}

const renameSchema = z.object({
  newName: z.string().min(1, "New category name is required"),
});

const mergeSchema = z.object({
  from: z.string().min(1),
  into: z.string().min(1),
});

export async function getCategoriesController(req: Request, res: Response) {
  try {
    const storeId = req.user?.storeId;
    if (!storeId) return res.status(401).json({ error: "Unauthorized" });

    const categories = await listStoreCategories(storeId);
    return res.json({ categories });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to load categories";
    return res.status(500).json({ error: msg });
  }
}

export async function renameCategoryController(req: Request, res: Response) {
  try {
    const storeId = req.user?.storeId;
    if (!storeId) return res.status(401).json({ error: "Unauthorized" });

    const oldName = toSingleParam(req.params.name);
    if (!oldName) return res.status(400).json({ error: "Category name is required" });

    const parsed = renameSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join(", ") });
    }

    await renameStoreCategory(storeId, oldName, parsed.data.newName);
    return res.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to rename category";
    return res.status(500).json({ error: msg });
  }
}

export async function mergeCategoriesController(req: Request, res: Response) {
  try {
    const storeId = req.user?.storeId;
    if (!storeId) return res.status(401).json({ error: "Unauthorized" });

    const parsed = mergeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join(", ") });
    }

    if (parsed.data.from === parsed.data.into) {
      return res.status(400).json({ error: "Cannot merge a category into itself" });
    }

    await mergeStoreCategories(storeId, parsed.data.from, parsed.data.into);
    return res.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to merge categories";
    return res.status(500).json({ error: msg });
  }
}

export async function deleteCategoryController(req: Request, res: Response) {
  try {
    const storeId = req.user?.storeId;
    if (!storeId) return res.status(401).json({ error: "Unauthorized" });

    const name = toSingleParam(req.params.name);
    if (!name) return res.status(400).json({ error: "Category name is required" });

    await deleteStoreCategory(storeId, name);
    return res.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to delete category";
    return res.status(500).json({ error: msg });
  }
}
