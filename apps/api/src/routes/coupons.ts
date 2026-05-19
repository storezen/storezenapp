import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import {
  createCouponController,
  deleteCouponController,
  listCouponsController,
  updateCouponController,
  validateCouponController,
} from "../controllers/coupons.controller";

const router = Router();

router.post("/", authenticate, createCouponController);
router.get("/", authenticate, listCouponsController);
router.put("/:id", authenticate, updateCouponController);
router.delete("/:id", authenticate, deleteCouponController);

router.get("/validate", validateCouponController);

export default router;

