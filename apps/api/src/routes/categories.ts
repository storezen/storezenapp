import { Router, type Request, type Response } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { requirePermission } from "../middlewares/rbac.js";
import {
  getCategoriesController,
  renameCategoryController,
  mergeCategoriesController,
  deleteCategoryController,
} from "../controllers/categories.controller.js";

const router = Router();

router.get("/", authenticate, requirePermission("products:read"), getCategoriesController);
router.patch("/:name", authenticate, requirePermission("products:update"), renameCategoryController);
router.post("/merge", authenticate, requirePermission("products:update"), mergeCategoriesController);
router.delete("/:name", authenticate, requirePermission("products:delete"), deleteCategoryController);

export default router;
