import helmet from "helmet";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import type { Request, Response, NextFunction } from "express";
import { doubleCsrf } from "csrf-csrf";

if (!process.env.CSRF_SECRET) {
  const msg = "[SECURITY] CSRF_SECRET is not set. " + (process.env.NODE_ENV === "production"
    ? "CSRF protection will be ineffective! Set CSRF_SECRET immediately."
    : "Using fallback secret — set CSRF_SECRET for production.");
  console.warn(msg);
}

// ── Helmet ──

export const securityHeaders = helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  frameguard: { action: "deny" },
  xssFilter: true,
  noSniff: true,
});

// ── CSRF Protection (double-submit cookie pattern) ──

const isProduction = process.env.NODE_ENV === "production";

const csrfUtils = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET ?? (process.env.NODE_ENV === "production" ? crypto.randomBytes(32).toString("hex") : "csrf-secret-dev"),
  getSessionIdentifier: (req) => {
    const xff = req.headers["x-forwarded-for"];
    const ip = typeof xff === "string" ? xff.split(",")[0].trim() : undefined;
    return ip || req.ip || req.socket.remoteAddress || "unknown";
  },
  cookieName: "__Host-csrf",
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
  },
  size: 64,
  ignoredMethods: ["GET", "HEAD", "OPTIONS"],
});

export const { generateCsrfToken, doubleCsrfProtection, invalidCsrfTokenError } = csrfUtils;

// ── Request Size Limiter ──

export function requestSizeLimiter(maxBytes = 1_048_576) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentLength = parseInt(req.headers["content-length"] ?? "0", 10);
    if (contentLength > maxBytes) {
      res.status(413).json({ error: "PAYLOAD_TOO_LARGE", message: `Request body exceeds ${Math.round(maxBytes / 1024)}KB limit` });
      return;
    }
    next();
  };
}

// ── Rate Limiters ──

export const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "TOO_MANY_REQUESTS", message: "Too many requests. Please try again later." },
});

export const authLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "TOO_MANY_REQUESTS", message: "Too many login attempts. Please try again later." },
});
