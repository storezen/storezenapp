import { Router } from "express";
import {
  adminLoginController,
  changePasswordController,
  forgotPasswordController,
  loginController,
  logoutController,
  meController,
  refreshController,
  registerController,
  resetPasswordController,
  updateProfileController,
} from "../controllers/auth.controller";
import { authenticate } from "../middlewares/authenticate";
import { validate } from "../middlewares/validate";
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/auth.validator";

const router = Router();

router.post("/register", validate(registerSchema), registerController);
router.post("/login", validate(loginSchema), loginController);
router.post("/admin/login", validate(loginSchema), adminLoginController);
router.post("/refresh", validate(refreshSchema), refreshController);
router.post("/logout", authenticate, logoutController);
router.post("/password/forgot", validate(forgotPasswordSchema), forgotPasswordController);
router.post("/password/reset", validate(resetPasswordSchema), resetPasswordController);
router.get("/me", authenticate, meController);
router.put("/profile", authenticate, validate(updateProfileSchema), updateProfileController);
router.put("/password/change", authenticate, validate(changePasswordSchema), changePasswordController);

export default router;
