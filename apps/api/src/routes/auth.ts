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
  verifyEmailController,
  resendVerificationController,
  publicResendVerificationController,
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
  verifyEmailSchema,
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
router.post("/verify-email", validate(verifyEmailSchema), verifyEmailController);
router.post("/resend-verification", authenticate, resendVerificationController);
router.post("/resend-verification/public", publicResendVerificationController);

// Admin recovery — only available when no admin user exists (idempotent, safe)
import { ensureAdminUser } from "../db/seed";
router.post("/admin/ensure", async (req, res) => {
  try {
    const user = await ensureAdminUser();
    return res.json({ message: "Admin user ensured", user: { id: user.id, email: user.email, plan: user.plan } });
  } catch (err: any) {
    const cause = err?.cause?.message ?? err?.message ?? "unknown";
    return res.status(500).json({ error: "Admin ensure failed", cause });
  }
});

export default router;
