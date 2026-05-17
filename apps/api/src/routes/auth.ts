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

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);
router.post("/admin/login", adminLoginController);
router.post("/refresh", refreshController);
router.post("/logout", authenticate, logoutController);
router.post("/password/forgot", forgotPasswordController);
router.post("/password/reset", resetPasswordController);
router.get("/me", authenticate, meController);
router.put("/profile", authenticate, updateProfileController);
router.put("/password/change", authenticate, changePasswordController);

export default router;
