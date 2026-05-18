import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { requirePermission } from "../middlewares/rbac";
import { attachPlanInfo } from "../middlewares/plan";
import {
  getPlans,
  getUserSubscription,
  getOrCreateFreeSubscription,
  createCheckoutSession,
  createPortalSession,
  cancelSubscription,
  resumeSubscription,
  getInvoiceHistory,
} from "../services/billing.service";
import { getAllUsage } from "../services/usage.service";

const router = Router();

// All billing routes require auth
router.use(authenticate);
router.use(attachPlanInfo);

router.get("/plans", async (_req, res) => {
  try {
    const plans = await getPlans();
    res.json({ plans });
  } catch {
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to load plans" });
  }
});

router.get("/subscription", async (req, res) => {
  try {
    const sub = await getUserSubscription(req.user!.id);
    if (!sub) {
      const fresh = await getOrCreateFreeSubscription(req.user!.id);
      res.json({ subscription: fresh.subscription, plan: fresh.plan });
      return;
    }
    res.json({ subscription: sub.subscription, plan: sub.plan });
  } catch {
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to load subscription" });
  }
});

router.get("/usage", async (req, res) => {
  try {
    const usage = await getAllUsage(req.user!.id);
    const sub = await getUserSubscription(req.user!.id);
    res.json({ usage, limits: sub?.plan.limits ?? {} });
  } catch {
    res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

router.post("/checkout", async (req, res) => {
  try {
    const { planSlug } = req.body;
    if (!planSlug) { res.status(400).json({ error: "VALIDATION", message: "planSlug is required" }); return; }

    const existing = await getUserSubscription(req.user!.id);
    if (existing && existing.plan.slug === planSlug) {
      res.status(400).json({ error: "ALREADY_ON_PLAN", message: "You are already on this plan" });
      return;
    }

    const result = await createCheckoutSession(req.user!.id, planSlug);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: "CHECKOUT_FAILED", message: error.message });
  }
});

// ── Stripe Customer Portal ──
router.post("/portal", async (req, res) => {
  try {
    const result = await createPortalSession(req.user!.id);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: "PORTAL_FAILED", message: error.message });
  }
});

// ── Cancel subscription (at period end) ──
router.post("/cancel", requirePermission("billing:manage"), async (req, res) => {
  try {
    await cancelSubscription(req.user!.id);
    res.json({ ok: true });
  } catch (error: any) {
    res.status(500).json({ error: "CANCEL_FAILED", message: error.message });
  }
});

// ── Resume cancelled subscription ──
router.post("/resume", requirePermission("billing:manage"), async (req, res) => {
  try {
    await resumeSubscription(req.user!.id);
    res.json({ ok: true });
  } catch (error: any) {
    res.status(500).json({ error: "RESUME_FAILED", message: error.message });
  }
});

// ── Invoice history ──
router.get("/invoices", async (req, res) => {
  try {
    const invoices = await getInvoiceHistory(req.user!.id);
    res.json({ invoices });
  } catch (error) {
    res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

export default router;
