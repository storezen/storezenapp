import { type NextFunction, type Request, type Response } from "express";
import { verifyToken } from "../services/auth.service";
import { isTokenBlacklisted } from "../services/jwt-blacklist.service";
import { TOKEN_COOKIE } from "../lib/cookies";

export interface AuthUser {
  id: string;
  email: string;
  storeId: string | null;
  role: "owner" | "admin" | "manager" | "viewer" | null;
  plan: string | null;
  isAdmin: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      tokenJti?: string;
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.slice("Bearer ".length);
  }

  if (!token) {
    token = req.cookies?.[TOKEN_COOKIE];
  }

  if (!token) {
    return res.status(401).json({ error: "UNAUTHORIZED", message: "Missing or invalid authorization header" });
  }

  try {
    const payload = verifyToken(token);

    // Check if token has been revoked (blacklisted)
    if (payload.jti) {
      const blacklisted = await isTokenBlacklisted(payload.jti);
      if (blacklisted) {
        return res.status(401).json({ error: "UNAUTHORIZED", message: "Token has been revoked" });
      }
      req.tokenJti = payload.jti;
    }

    req.user = {
      id: payload.userId,
      email: payload.email,
      storeId: payload.storeId,
      role: payload.role,
      plan: payload.plan,
      isAdmin: payload.plan === "admin",
    };
    return next();
  } catch {
    return res.status(401).json({ error: "UNAUTHORIZED", message: "Invalid or expired token" });
  }
}
