import helmet from "helmet";
import type { Request, Response, NextFunction } from "express";
import { doubleCsrf } from "csrf-csrf";

if (process.env.NODE_ENV === "production" && !process.env.CSRF_SECRET) {
  console.warn("[SECURITY] CSRF_SECRET is not set. Using insecure fallback in production!");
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
  getSecret: () => process.env.CSRF_SECRET ?? "csrf-secret-change-in-production",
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
