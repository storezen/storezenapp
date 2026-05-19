import { Router, type IRouter } from "express";
import { apiLimiter, authLimiter, orderLimiter } from "../middlewares/rateLimit.js";
import { cacheControl, noCache } from "../middlewares/cache.js";
import { authenticate } from "../middlewares/authenticate.js";
import { resolveTenant } from "../middlewares/tenant.js";
import { requirePermission, requirePlatformAdmin } from "../middlewares/rbac.js";

import healthRouter from "./health.js";
import bundlesRouter from "./bundles.routes.js";
import storeBundlesRouter from "./store-bundles.routes.js";
import cartsRouter from "./carts.routes.js";
import storeCollectionsRouter from "./store-collections.routes.js";
import productsRouter from "./products.js";
import authRouter from "./auth.js";
import ordersRouter from "./orders.js";
import storesRouter from "./stores.js";
import couponsRouter from "./coupons.js";
import adminRouter from "./admin.js";
import webhooksRouter from "./webhooks.js";
import shippingRouter from "./shipping.js";
import influencersRouter from "./influencers.js";
import refRouter from "./ref.js";
import aiRouter from "./ai.js";
import reviewsRouter from "./reviews.routes.js";
import adminStoreRouter from "./admin-store.js";
import inventoryStoreRouter from "./inventory-store.js";
import bundlesStoreRouter from "./bundles-store.routes.js";
import cmsRouter from "./cms.js";
import storeCmsRouter from "./store-cms.routes.js";
import visitorsRouter from "./visitors.js";
import eventsRouter, { publicEventsRouter } from "./events.js";
import notificationsRouter from "./notifications.js";
import teamRouter from "./team.js";
import developersRouter from "./developers.js";
import reportsRouter from "./reports.js";
import mediaRouter from "./media.js";
import categoriesRouter from "./categories.js";
import referralsRouter from "./referrals.js";
import billingRouter from "./billing.js";

import { getStoreBySlugController } from "../controllers/stores.controller";
import { getPublicProductsController } from "../controllers/products.controller";
import { placeOrderController, getCustomersAggregateController, getCustomersExportController, trackOrderController } from "../controllers/orders.controller";

const router: IRouter = Router();

router.use(apiLimiter);

// ============================================
// ADMIN ROUTES — BEFORE tenant/auth (platform admin has no store)
// ============================================
router.use("/admin", authenticate, requirePlatformAdmin(), adminRouter);

// ============================================
// PUBLIC ROUTES - No auth required
// ============================================
router.get("/products/public", cacheControl(120), getPublicProductsController);
router.post("/orders", noCache, orderLimiter, resolveTenant, (req: any, res: any, next: any) => {
  if (!req.tenant) return res.status(400).json({ error: "TENANT_REQUIRED" });
  placeOrderController(req, res);
});

// Public order tracking (no auth required)
router.get("/orders/track", noCache, trackOrderController);

router.use(healthRouter);

// Auth routes (with rate limit, never cache)
router.use("/auth", noCache, authLimiter, authRouter);

// ── Public event tracking (no auth — called from store frontend) ──
router.use("/events", publicEventsRouter);

// ============================================
// TENANT ROUTES - Require store context
// ============================================
router.use(noCache);
router.use(resolveTenant);

// All tenant routes require authentication
router.use(authenticate);

// Store management (includes /stores/my, /stores/my/theme, /stores/my/pages, etc.)
router.use("/stores", storesRouter);

// Public store by slug — MUST come after storesRouter so /stores/my etc. match first
router.get("/stores/:slug", cacheControl(300), getStoreBySlugController);

// Products, Collections, Orders, Coupons
router.use("/products", productsRouter);
router.use("/collections", storeCollectionsRouter);
router.use("/orders", ordersRouter);
router.get("/customers", requirePermission("orders:read"), getCustomersAggregateController);
router.get("/customers/export", requirePermission("orders:read"), getCustomersExportController);
router.use("/coupons", couponsRouter);

// Other routes
router.use(storeBundlesRouter);
router.use(bundlesRouter);
router.use(bundlesStoreRouter);
router.use(cartsRouter);
router.use(webhooksRouter);
router.use(shippingRouter);
router.use(influencersRouter);
router.use(refRouter);
router.use(aiRouter);
router.use(reviewsRouter);
router.use(adminStoreRouter);
router.use(inventoryStoreRouter);

router.use(cmsRouter);
router.use("/:storeSlug/cms", storeCmsRouter);
router.use("/visitors", visitorsRouter);

// Private events (funnel, products, live — require auth)
router.use("/events", eventsRouter);
router.use("/notifications", notificationsRouter);
router.use("/team", teamRouter);
router.use("/developers", developersRouter);
router.use("/reports", reportsRouter);
router.use("/media", mediaRouter);
router.use("/categories", categoriesRouter);
router.use("/billing", billingRouter);
router.use(referralsRouter);

export default router;
