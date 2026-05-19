import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import {
  createMyCampaignController,
  deleteMyCampaignController,
  getMyCampaignsController,
  getMyStoreAnalyticsController,
  getMyStoreController,
  getMyStorePagesController,
  getStoreStatsController,
  patchMyCampaignController,
  updateMyStoreController,
  updateStoreDeliveryController,
  updateStoreNotificationsController,
  updateStorePagesController,
  updateStorePaymentController,
  updateStorePixelController,
  updateStoreThemeController,
} from "../controllers/stores.controller";

const router = Router();

router.get("/my", authenticate, getMyStoreController);
router.put("/my", authenticate, updateMyStoreController);
router.patch("/my", authenticate, updateMyStoreController);
router.put("/my/theme", authenticate, updateStoreThemeController);
router.patch("/my/theme", authenticate, updateStoreThemeController);
router.put("/my/pixel", authenticate, updateStorePixelController);
router.patch("/my/pixel", authenticate, updateStorePixelController);
router.put("/my/delivery", authenticate, updateStoreDeliveryController);
router.patch("/my/delivery", authenticate, updateStoreDeliveryController);
router.put("/my/payment", authenticate, updateStorePaymentController);
router.patch("/my/payment", authenticate, updateStorePaymentController);
router.put("/my/notifications", authenticate, updateStoreNotificationsController);
router.patch("/my/notifications", authenticate, updateStoreNotificationsController);
router.get("/my/pages", authenticate, getMyStorePagesController);
router.put("/my/pages", authenticate, updateStorePagesController);
router.get("/my/stats", authenticate, getStoreStatsController);
router.get("/my/analytics", authenticate, getMyStoreAnalyticsController);
router.get("/my/campaigns", authenticate, getMyCampaignsController);
router.post("/my/campaigns", authenticate, createMyCampaignController);
router.patch("/my/campaigns/:id", authenticate, patchMyCampaignController);
router.delete("/my/campaigns/:id", authenticate, deleteMyCampaignController);

export default router;

