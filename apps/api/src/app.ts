import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import pinoHttp from "pino-http";
import cookieParser from "cookie-parser";
import router from "./routes";
import { logger } from "./lib/logger";
import { initSentry, setupSentryErrorHandler } from "./lib/sentry";
import { initCloudinary } from "./lib/cloudinary";
import { corsMiddleware } from "./middlewares/cors";
import { securityHeaders, doubleCsrfProtection as csrfProtection, requestSizeLimiter, apiLimiter, authLimiter } from "./middlewares/security";
import { initializeWhatsAppAutomation, initializeWebSocket } from "./services/orders";
import { initializeCourierAdapters } from "./services/courierRegistry";
import { initializeShippingService } from "./services/shipping";
import stripeWebhookRouter from "./routes/stripe-webhook";
import { initializeWebhookDispatcher } from "./services/webhookDispatcher";
import { initializeNotificationService } from "./services/notification.service";
import { processQueue, retryFailedNotifications } from "./services/notification.service";

const app: Express = express();
export default app;

// Trust Render's proxy for correct req.secure, req.protocol, req.ip
app.set("trust proxy", 1);

// Unhandled rejection logging (process exit handled in index.ts)
process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled Promise rejection");
});

const httpServer = createServer(app);

// Initialize WebSocket for real-time order updates
export const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_ORIGINS?.split(",").map(s => s.trim()).filter(Boolean) ?? [],
    methods: ["GET", "POST"],
    credentials: true,
  },
  path: "/socket.io",
});

// WebSocket authentication middleware
import { verifyToken } from "./services/auth.service";
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token ?? socket.handshake.query?.token;
    if (token && typeof token === "string") {
      const payload = verifyToken(token);
      (socket as any).user = payload;
    }
  } catch {
    return next(new Error("Invalid token"));
  }
  next();
});

// Initialize modules on startup
async function initializeModules() {
  try {
    // Initialize error monitoring
    initSentry();

    // Initialize media service
    initCloudinary();

    // Initialize WhatsApp automation (event listeners)
    initializeWhatsAppAutomation();
    if (process.env.NODE_ENV !== "production") {
      logger.info("[App] WhatsApp automation initialized");
    }

    // Initialize courier adapters from environment (legacy)
    initializeCourierAdapters({
      postexApiKey: process.env.POSTEX_API_KEY,
      postexApiUrl: process.env.POSTEX_API_URL,
      defaultCourier: process.env.DEFAULT_COURIER || "generic",
    });
    if (process.env.NODE_ENV !== "production") {
      logger.info("[App] Courier adapters initialized (legacy)");
    }

    // Initialize unified ShippingService with provider config
    initializeShippingService({
      postexApiKey: process.env.POSTEX_API_KEY,
      postexApiUrl: process.env.POSTEX_API_URL,
      leopardsApiKey: process.env.LEOPARDS_API_KEY,
      leopardsApiUrl: process.env.LEOPARDS_API_URL,
      defaultProvider: process.env.DEFAULT_COURIER || "postex",
    });
    if (process.env.NODE_ENV !== "production") {
      logger.info("[App] ShippingService initialized");
    }

    // Initialize real-time WebSocket sync
    initializeWebSocket();
    if (process.env.NODE_ENV !== "production") {
      logger.info("[App] WebSocket server initialized");
    }

    // Initialize outgoing webhook dispatcher
    initializeWebhookDispatcher();

    // Initialize notification service (EventBus listener)
    initializeNotificationService();

    // Process notification queue every 10s
    setInterval(() => {
      processQueue().catch((err) => logger.error({ err }, "Notification queue processing failed"));
    }, 10000);

    // Retry failed notifications every 5min
    setInterval(() => {
      retryFailedNotifications(20).catch((err) => logger.error({ err }, "Failed notification retry failed"));
    }, 300000);
  } catch (error) {
    logger.error({ err: error }, "[App] Module initialization error");
  }
}

// Run initialization
initializeModules();

io.on("connection", (socket) => {
  if (process.env.NODE_ENV !== "production") {
    logger.info({ socketId: socket.id }, "[Socket] Client connected");
  }

  const socketUser = (socket as any).user;

  // Join store room for order broadcasts (only if user owns/accesses this store)
  socket.on("join_store", (storeId: string) => {
    if (!socketUser) {
      // Unauthenticated users can only join public rooms
      return;
    }
    // Verify user has access to this store
    if (socketUser.storeId === storeId || socketUser.plan === "admin") {
      socket.join(`store_${storeId}`);
    }
    if (process.env.NODE_ENV !== "production") {
      logger.info({ socketId: socket.id, storeId, userId: socketUser?.userId }, "[Socket] Joined store room");
    }
  });

  // Subscribe to specific order for tracking (auth required)
  socket.on("subscribe_order", (orderId: string) => {
    if (!socketUser) return;
    socket.join(`order_${orderId}`);
    if (process.env.NODE_ENV !== "production") {
      logger.info({ socketId: socket.id, orderId }, "[Socket] Subscribed to order");
    }
  });

  socket.on("unsubscribe_order", (orderId: string) => {
    socket.leave(`order_${orderId}`);
  });

  // Heartbeat for session tracking (no auth required — public analytics)
  socket.on("heartbeat", (data: { storeId: string; sessionId: string }) => {
    socket.join(`session_${data.sessionId}`);
  });

  socket.on("disconnect", (reason) => {
    if (process.env.NODE_ENV !== "production") {
      logger.info({ socketId: socket.id, reason }, "[Socket] Client disconnected");
    }
  });
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(securityHeaders);
app.use(corsMiddleware);
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);
// Stripe webhook needs raw body — mount before express.json
app.use("/api", stripeWebhookRouter);
app.use(requestSizeLimiter());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// CSRF protection on state-changing API routes
// Skip for: auth, GET/HEAD/OPTIONS, and Bearer-token requests (token auth is immune to CSRF)
app.use("/api", (req, res, next) => {
  if (req.path.startsWith("/auth/") || req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }
  // Bearer token auth is not susceptible to CSRF (cross-origin attackers cannot set custom headers)
  if (req.headers.authorization?.startsWith("Bearer ")) {
    return next();
  }
  csrfProtection(req, res, next);
});

app.get('/', (req, res) => {
  const frontendUrl = process.env.FRONTEND_ORIGINS?.split(',')[0]?.trim() || 'http://localhost:3001';
  res.redirect(frontendUrl);
});

app.use("/api", router);

// JSON 404 for unknown API routes (don't return HTML)
app.use((req, res) => {
  if (req.path.startsWith("/api")) {
    res.status(404).json({ error: "NOT_FOUND", message: `Route not found: ${req.method} ${req.path}` });
  }
});

// Sentry error handler
setupSentryErrorHandler(app);

// Global error handler (fallback when Sentry is disabled or misses errors)
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  logger.error({ err, path: req.path, method: req.method }, "Unhandled error");
  res.status(500).json({ error: "INTERNAL_ERROR", message: process.env.NODE_ENV === "production" ? "An unexpected error occurred" : err.message });
});

export { httpServer };