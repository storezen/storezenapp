import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { requirePermission } from "../middlewares/rbac";
import {
  getOrdersController,
  getOrderByIdController,
  updateOrderStatusController,
  bulkStatusController,
  exportOrdersController,
  getOrderEventsController,
} from "../controllers/orders.controller";

const router = Router();

// All routes require tenant + auth (handled by parent router)

// List orders (viewer+)
router.get("/", authenticate, requirePermission("orders:read"), getOrdersController);

// Get single order (viewer+)
router.get("/:id", authenticate, requirePermission("orders:read"), getOrderByIdController);

// Bulk update status
router.post("/bulk-status", authenticate, requirePermission("orders:update"), bulkStatusController);

// Update order status (manager+)
router.put("/:id/status", authenticate, requirePermission("orders:update"), updateOrderStatusController);

// Export orders CSV (viewer+)
router.get("/export/csv", authenticate, requirePermission("orders:read"), exportOrdersController);

// Order event timeline (viewer+)
router.get("/:id/events", authenticate, requirePermission("orders:read"), getOrderEventsController);

export default router;
