import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import {
  getAdminStatsController,
  getAuditLogsController,
  getPlatformSettingsController,
  listStoresController,
  listUsersController,
  listAllProductsController,
  toggleStoreController,
  toggleUserBanController,
  updatePlatformSettingsController,
  updateStorePlanController,
  updateUserPlanController,
  listFeatureFlagsController,
  createFeatureFlagController,
  updateFeatureFlagController,
  deleteFeatureFlagController,
} from "../controllers/admin.controller";

const router = Router();

router.use(authenticate);

router.get("/admin/stats", getAdminStatsController);
router.get("/admin/stores", listStoresController);
router.put("/admin/stores/:id/toggle", toggleStoreController);
router.put("/admin/stores/:id/plan", updateStorePlanController);
router.get("/admin/users", listUsersController);
router.put("/admin/users/:id/ban", toggleUserBanController);
router.put("/admin/users/:id/plan", updateUserPlanController);
router.get("/admin/products", listAllProductsController);
router.get("/admin/settings", getPlatformSettingsController);
router.put("/admin/settings", updatePlatformSettingsController);
router.get("/admin/logs", getAuditLogsController);
router.get("/admin/ping", (_req, res) => {
  res.json({ pong: true });
});

router.get("/admin/feature-flags", listFeatureFlagsController);
router.post("/admin/feature-flags", createFeatureFlagController);
router.patch("/admin/feature-flags/:id", updateFeatureFlagController);
router.delete("/admin/feature-flags/:id", deleteFeatureFlagController);

export default router;

