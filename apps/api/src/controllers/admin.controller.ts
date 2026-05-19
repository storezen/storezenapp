import { type Request, type Response } from "express";
import {
  getAdminPlatformSettings,
  getPlatformStats,
  getStores,
  getUsers,
  toggleStore,
  toggleUser,
  updateAdminPlatformSettings,
  updateUserPlanByAdmin,
  updateStoreOwnerPlan,
  getUserDetail,
  bulkToggleStores,
  bulkUpdateStorePlans,
  getRecentAuditLogs,
} from "../services/admin.service";
import {
  getFeatureFlagsService,
  createFeatureFlagService,
  updateFeatureFlagService,
  deleteFeatureFlagService,
} from "../services/feature-flags.service";
import { listLowStockProducts, listOutOfStockProducts, listTopProductsByStock, listAllProductsAdmin } from "../repositories/products.repository";
import {
  adminStoresQuerySchema,
  adminUsersQuerySchema,
  updatePlatformSettingsSchema,
  updateStorePlanSchema,
  updateUserPlanSchema,
} from "../validators/admin.validator";
import { logger } from "../lib/logger";

function one(value: string | string[] | undefined) {
  if (!value) return "";
  return Array.isArray(value) ? value[0] : value;
}

function adminId(req: Request): string {
  return req.user?.id ?? "unknown";
}

export async function getAdminStatsController(_req: Request, res: Response) {
  try {
    const stats = await getPlatformStats();
    return res.json(stats);
  } catch (err) {
    logger.error({ err }, "Failed to fetch admin stats");
    return res.status(500).json({ error: "Failed to fetch admin stats" });
  }
}

export async function listStoresController(req: Request, res: Response) {
  try {
    const parsed = adminStoresQuerySchema.safeParse(req.query);
    if (!parsed.success) { const issues = parsed.error.issues.map((i) => i.message).join(", "); return res.status(400).json({ error: issues }); }
    const query = parsed.data;
    const stores = await getStores({
      page: query.page ?? 1,
      search: query.search,
      status: query.status,
    });
    return res.json({ stores });
  } catch (err) {
    logger.error({ err }, "Failed to list stores");
    return res.status(500).json({ error: "Failed to list stores" });
  }
}

export async function toggleStoreController(req: Request, res: Response) {
  try {
    const storeId = one(req.params.id);
    const store = await toggleStore(storeId, adminId(req));
    return res.json(store);
  } catch (error) {
    if (error instanceof Error && error.message === "StoreNotFound") {
      return res.status(404).json({ error: "Store not found" });
    }
    return res.status(500).json({ error: "Failed to toggle store" });
  }
}

export async function updateStorePlanController(req: Request, res: Response) {
  try {
    const storeId = one(req.params.id);
    const parsed = updateStorePlanSchema.safeParse(req.body);
    if (!parsed.success) { const issues = parsed.error.issues.map((i) => i.message).join(", "); return res.status(400).json({ error: issues }); }
    const { plan } = parsed.data;
    const user = await updateStoreOwnerPlan(storeId, plan, adminId(req));
    return res.json(user);
  } catch (error) {
    if (error instanceof Error && error.message === "StoreNotFound") {
      return res.status(404).json({ error: "Store not found" });
    }
    return res.status(500).json({ error: "Failed to update plan" });
  }
}

export async function listUsersController(req: Request, res: Response) {
  try {
    const parsed = adminUsersQuerySchema.safeParse(req.query);
    if (!parsed.success) { const issues = parsed.error.issues.map((i) => i.message).join(", "); return res.status(400).json({ error: issues }); }
    const query = parsed.data;
    const users = await getUsers({
      page: query.page ?? 1,
      search: query.search,
    });
    return res.json({ users });
  } catch (err) {
    logger.error({ err }, "Failed to list users");
    return res.status(500).json({ error: "Failed to list users" });
  }
}

export async function toggleUserBanController(req: Request, res: Response) {
  try {
    const userId = one(req.params.id);
    const user = await toggleUser(userId, adminId(req));
    return res.json(user);
  } catch (error) {
    if (error instanceof Error && error.message === "UserNotFound") {
      return res.status(404).json({ error: "User not found" });
    }
    return res.status(500).json({ error: "Failed to update user ban state" });
  }
}

export async function updateUserPlanController(req: Request, res: Response) {
  try {
    const userId = one(req.params.id);
    const parsed = updateUserPlanSchema.safeParse(req.body);
    if (!parsed.success) { const issues = parsed.error.issues.map((i) => i.message).join(", "); return res.status(400).json({ error: issues }); }
    const user = await updateUserPlanByAdmin(userId, parsed.data.plan, adminId(req));
    return res.json(user);
  } catch (error) {
    if (error instanceof Error && error.message === "UserNotFound") {
      return res.status(404).json({ error: "User not found" });
    }
    return res.status(500).json({ error: "Failed to update user plan" });
  }
}

export async function getPlatformSettingsController(_req: Request, res: Response) {
  try {
    const settings = await getAdminPlatformSettings();
    return res.json(settings);
  } catch (err) {
    logger.error({ err }, "Failed to fetch platform settings");
    return res.status(500).json({ error: "Failed to fetch platform settings" });
  }
}

export async function updatePlatformSettingsController(req: Request, res: Response) {
  try {
    const parsed = updatePlatformSettingsSchema.safeParse(req.body);
    if (!parsed.success) { const issues = parsed.error.issues.map((i) => i.message).join(", "); return res.status(400).json({ error: issues }); }
    const settings = await updateAdminPlatformSettings(parsed.data, adminId(req));
    return res.json(settings);
  } catch (err) {
    logger.error({ err }, "Failed to update platform settings");
    return res.status(500).json({ error: "Failed to update platform settings" });
  }
}

export async function getLowStockController(req: Request, res: Response) {
  try {
    if (!req.user?.storeId) return res.status(401).json({ error: "Unauthorized" });
    const products = await listLowStockProducts(req.user.storeId);
    return res.json({ products });
  } catch (err) {
    logger.error({ err }, "Failed to fetch low stock products");
    return res.status(500).json({ error: "Failed to fetch low stock products" });
  }
}

export async function getOutOfStockController(req: Request, res: Response) {
  try {
    if (!req.user?.storeId) return res.status(401).json({ error: "Unauthorized" });
    const products = await listOutOfStockProducts(req.user.storeId);
    return res.json({ products });
  } catch (err) {
    logger.error({ err }, "Failed to fetch out of stock products");
    return res.status(500).json({ error: "Failed to fetch out of stock products" });
  }
}

export async function getTopStockController(req: Request, res: Response) {
  try {
    if (!req.user?.storeId) return res.status(401).json({ error: "Unauthorized" });
    const products = await listTopProductsByStock(req.user.storeId);
    return res.json({ products });
  } catch (err) {
    logger.error({ err }, "Failed to fetch top stock products");
    return res.status(500).json({ error: "Failed to fetch top stock products" });
  }
}

export async function listAllProductsController(req: Request, res: Response) {
  try {
    const search = req.query.q as string | undefined;
    const rawStatus = req.query.status as string | undefined;
    const status = rawStatus === "active" || rawStatus === "draft" || rawStatus === "all" ? rawStatus : undefined;
    const limit = Math.min(Number(req.query.limit) || 100, 1000);
    const products = await listAllProductsAdmin({ limit, search, status });
    return res.json({ products });
  } catch (err) {
    logger.error({ err }, "Failed to fetch products");
    return res.status(500).json({ error: "Failed to fetch products" });
  }
}

export async function getUserDetailController(req: Request, res: Response) {
  try {
    const userId = one(req.params.id);
    const user = await getUserDetail(userId);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json({ user });
  } catch (err) {
    logger.error({ err }, "Failed to fetch user detail");
    return res.status(500).json({ error: "Failed to fetch user detail" });
  }
}

export async function bulkToggleStoresController(req: Request, res: Response) {
  try {
    const { storeIds } = req.body as { storeIds?: string[] };
    if (!storeIds || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "storeIds array is required" });
    }
    const result = await bulkToggleStores(storeIds, adminId(req));
    return res.json({ updated: result });
  } catch (err) {
    logger.error({ err }, "Failed to bulk toggle stores");
    return res.status(500).json({ error: "Failed to bulk toggle stores" });
  }
}

export async function bulkUpdateStorePlanController(req: Request, res: Response) {
  try {
    const { storeIds, plan } = req.body as { storeIds?: string[]; plan?: string };
    if (!storeIds || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "storeIds array is required" });
    }
    if (!plan || typeof plan !== "string") {
      return res.status(400).json({ error: "plan is required" });
    }
    const result = await bulkUpdateStorePlans(storeIds, plan, adminId(req));
    return res.json({ updated: result });
  } catch (err) {
    logger.error({ err }, "Failed to bulk update store plans");
    return res.status(500).json({ error: "Failed to bulk update store plans" });
  }
}

export async function getAuditLogsController(_req: Request, res: Response) {
  try {
    const logs = await getRecentAuditLogs(20);
    return res.json({ logs });
  } catch (err) {
    logger.error({ err }, "Failed to fetch audit logs");
    return res.status(500).json({ error: "Failed to fetch audit logs" });
  }
}

export async function listFeatureFlagsController(_req: Request, res: Response) {
  try {
    const flags = await getFeatureFlagsService();
    return res.json({ flags });
  } catch (err) {
    logger.error({ err }, "Failed to list feature flags");
    return res.status(500).json({ error: "Failed to list feature flags" });
  }
}

export async function createFeatureFlagController(req: Request, res: Response) {
  try {
    const { key, name, description, enabled, category, rolloutPercent } = req.body;
    if (!key || !name) {
      return res.status(400).json({ error: "key and name are required" });
    }
    const flag = await createFeatureFlagService({ key, name, description, enabled, category, rolloutPercent });
    return res.status(201).json({ flag });
  } catch (err) {
    if (err instanceof Error && err.message === "FeatureFlagAlreadyExists") {
      return res.status(409).json({ error: "Feature flag with this key already exists" });
    }
    logger.error({ err }, "Failed to create feature flag");
    return res.status(500).json({ error: "Failed to create feature flag" });
  }
}

export async function updateFeatureFlagController(req: Request, res: Response) {
  try {
    const id = one(req.params.id);
    const { name, description, enabled, category, rolloutPercent } = req.body;
    const flag = await updateFeatureFlagService(id, { name, description, enabled, category, rolloutPercent });
    if (!flag) {
      return res.status(404).json({ error: "Feature flag not found" });
    }
    return res.json({ flag });
  } catch (err) {
    logger.error({ err }, "Failed to update feature flag");
    return res.status(500).json({ error: "Failed to update feature flag" });
  }
}

export async function deleteFeatureFlagController(req: Request, res: Response) {
  try {
    const id = one(req.params.id);
    await deleteFeatureFlagService(id);
    return res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete feature flag");
    return res.status(500).json({ error: "Failed to delete feature flag" });
  }
}
