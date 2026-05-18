import { type NextFunction, type Request, type Response } from "express";
import { and, eq } from "drizzle-orm";
import { db, storeUsersTable, ROLE_PERMISSIONS } from "../db";
import { logger } from "../lib/logger";

type Role = keyof typeof ROLE_PERMISSIONS;

export type Permission = 
  | "store:read" | "store:update" | "store:delete"
  | "users:read" | "users:invite" | "users:manage" | "users:remove"
  | "products:read" | "products:create" | "products:update" | "products:delete"
  | "orders:read" | "orders:update" | "orders:delete"
  | "collections:read" | "collections:create" | "collections:update" | "collections:delete"
  | "billing:read" | "billing:manage"
  | "settings:read" | "settings:update"
  | "ai:use";

/**
 * RBAC Middleware
 * Enforces role-based permissions before controller execution
 * 
 * Usage:
 * - requirePermission("products:create")
 * - requireAnyRole(["owner", "admin"])
 * - requireRole("owner")
 */
export function requirePermission(permission: Permission) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Auth check
      if (!req.user) {
        return res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
      }

      // Admin bypass store-level RBAC entirely
      if (req.user.isAdmin) {
        return next();
      }

      // Tenant check — fall back to req.user.storeId when subdomain/x-store-slug unavailable
      const storeId = req.tenant?.storeId ?? req.user.storeId;
      if (!storeId) {
        return res.status(400).json({ error: "TENANT_REQUIRED", message: "Store context required" });
      }

      const { id: userId, role } = req.user;

      // Owner has all permissions
      if (role === "owner") {
        return next();
      }

      // Get user's store role from database
      const [storeUser] = await db
        .select()
        .from(storeUsersTable)
        .where(and(eq(storeUsersTable.userId, userId), eq(storeUsersTable.storeId, storeId), eq(storeUsersTable.status, "active")))
        .limit(1);

      if (!storeUser) {
        return res.status(403).json({ error: "FORBIDDEN", message: "Access denied to this store" });
      }

      // Get role-based permissions
      const permissions = ROLE_PERMISSIONS[storeUser.role as Role] || [];

      // Check custom permissions (if any)
      const customPermissions = (storeUser.permissions as string[]) || [];
      const allPermissions = [...permissions, ...customPermissions];

      // Check if user has the required permission
      if (!allPermissions.includes(permission)) {
        return res.status(403).json({
          error: "FORBIDDEN",
          message: `Missing required permission: ${permission}`,
        });
      }

      return next();
    } catch (error) {
      logger.error({ err: error }, "RBAC error");
      return res.status(500).json({ error: "INTERNAL_ERROR", message: "Permission check failed" });
    }
  };
}

/**
 * Require specific role(s)
 */
export function requireRole(...allowedRoles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
      }

      if (req.user.isAdmin) {
        return next();
      }

      const storeId = req.tenant?.storeId ?? req.user.storeId;
      if (!storeId) {
        return res.status(400).json({ error: "TENANT_REQUIRED", message: "Store context required" });
      }

      const { id: userId } = req.user;

      // Check store_users table
      const [storeUser] = await db
        .select()
        .from(storeUsersTable)
        .where(and(eq(storeUsersTable.userId, userId), eq(storeUsersTable.storeId, storeId), eq(storeUsersTable.status, "active")))
        .limit(1);

      if (!storeUser) {
        return res.status(403).json({ error: "FORBIDDEN", message: "Access denied to this store" });
      }

      if (!allowedRoles.includes(storeUser.role as Role)) {
        return res.status(403).json({
          error: "FORBIDDEN",
          message: `Role '${storeUser.role}' is not authorized. Required: ${allowedRoles.join(" or ")}`,
        });
      }

      // Update req.user with role from DB
      req.user.role = storeUser.role as Role;

      return next();
    } catch (error) {
      logger.error({ err: error }, "Role check error");
      return res.status(500).json({ error: "INTERNAL_ERROR", message: "Role verification failed" });
    }
  };
}

/**
 * Require platform admin (plan === "admin") — skips store-level RBAC.
 */
export function requirePlatformAdmin() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
    }
    if (req.user.isAdmin) {
      return next();
    }
    return res.status(403).json({ error: "FORBIDDEN", message: "Platform admin access required" });
  };
}

/**
 * Require owner only (most restrictive)
 */
export function requireOwner() {
  return requireRole("owner");
}

/**
 * Require owner or admin. For platform admins (plan === "admin"), bypasses store-level check.
 */
export function requireAdmin() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
    }
    if (req.user.isAdmin) {
      return next();
    }
    const handler = requireRole("owner", "admin");
    return handler(req, res, next);
  };
}

/**
 * Require owner, admin, or manager
 */
export function requireManager() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
    }
    if (req.user.isAdmin) {
      return next();
    }
    const handler = requireRole("owner", "admin", "manager");
    return handler(req, res, next);
  };
}
