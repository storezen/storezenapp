import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { requirePermission } from "../middlewares/rbac";
import {
  merchantCreateController,
  merchantDeleteController,
  merchantGetProductIdsController,
  merchantListController,
  merchantPatchController,
  merchantSetProductsController,
  publicListController,
} from "../controllers/store-collections.controller";

const router = Router();

// Public collections (no auth)
router.get("/public", publicListController);

// Authenticated routes - RBAC applied

// List collections (viewer+)
router.get("/", authenticate, requirePermission("collections:read"), merchantListController);

// Create collection (manager+)
router.post("/", authenticate, requirePermission("collections:create"), merchantCreateController);

// Update collection (manager+)
router.patch("/:id", authenticate, requirePermission("collections:update"), merchantPatchController);

// Delete collection (admin+)
router.delete("/:id", authenticate, requirePermission("collections:delete"), merchantDeleteController);

// Manage collection products (manager+)
router.put("/:id/products", authenticate, requirePermission("collections:update"), merchantSetProductsController);
router.get("/:id/products", authenticate, requirePermission("collections:read"), merchantGetProductIdsController);

export default router;
