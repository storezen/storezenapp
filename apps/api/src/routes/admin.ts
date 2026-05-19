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

router.get("/stats", getAdminStatsController);
router.get("/stores", listStoresController);
router.put("/stores/:id/toggle", toggleStoreController);
router.put("/stores/:id/plan", updateStorePlanController);
router.get("/users", listUsersController);
router.put("/users/:id/ban", toggleUserBanController);
router.put("/users/:id/plan", updateUserPlanController);
router.get("/products", listAllProductsController);
router.get("/settings", getPlatformSettingsController);
router.put("/settings", updatePlatformSettingsController);
router.get("/logs", getAuditLogsController);
router.get("/ping", (_req, res) => {
  res.json({ pong: true });
});
router.get("/feature-flags", listFeatureFlagsController);
router.post("/feature-flags", createFeatureFlagController);
router.patch("/feature-flags/:id", updateFeatureFlagController);
router.delete("/feature-flags/:id", deleteFeatureFlagController);

export default router;

