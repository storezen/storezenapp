import { type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import { findUserById, updateUserById, revokeAllUserRefreshTokens } from "../repositories/auth.repository";
import { db, storesTable, usersTable } from "../db";
import {
  adminLogin,
  changePassword,
  login,
  refreshAccessToken,
  register,
  requestPasswordReset,
  resetPassword,
  updateProfile,
  verifyEmail,
  resendVerificationEmail,
  sendVerificationEmail,
} from "../services/auth.service";
import { recordFailedAttempt, clearAttempts, isBlocked } from "../services/brute-force.service";
import { blacklistToken } from "../services/jwt-blacklist.service";
import { tokenCookie, refreshCookie, clearAuthCookies, REFRESH_COOKIE } from "../lib/cookies";
import { sendLoginAlertEmail } from "../lib/email";
import { logger } from "../lib/logger";

function setAuthCookies(res: Response, result: { token: string; refreshToken: string }) {
  const [tName, tVal, tOpts] = tokenCookie(result.token);
  const [rName, rVal, rOpts] = refreshCookie(result.refreshToken);
  res.cookie(tName, tVal, tOpts);
  res.cookie(rName, rVal, rOpts);
}

export async function registerController(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body;
    const result = await register(name, email.toLowerCase(), password);
    setAuthCookies(res, result);
    return res.status(201).json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Registration failed";
    if (msg === "Email already exists") return res.status(409).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function loginController(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const bfKey = `login:${email.toLowerCase()}:${ip}`;

    // Check brute force block
    const blocked = await isBlocked(bfKey);
    if (blocked) {
      logger.warn({ email, ip }, "Blocked login attempt (brute force)");
      return res.status(429).json({ error: "Too many attempts. Try again later." });
    }

    const result = await login(email.toLowerCase(), password);
    await clearAttempts(bfKey);
    setAuthCookies(res, result);

    // Send login alert (non-blocking)
    sendLoginAlertEmail(email.toLowerCase(), {
      ip,
      time: new Date().toISOString(),
      storeName: (result.user as any)?.storeName,
    }).catch((err) => logger.error({ err }, "Login alert email failed"));

    return res.json(result);
  } catch (error: any) {
    const cause = error?.cause?.message ?? "";
    const msg = error instanceof Error ? error.message : "Login failed";
    logger.error({ err: msg, cause, jti: (error as any)?.query?.slice(0, 60) }, "Login failed");
    if (msg === "Invalid email or password") {
      const email = req.body.email?.toLowerCase() ?? "unknown";
      const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
      const bfKey = `login:${email}:${ip}`;
      recordFailedAttempt(bfKey).catch((err) => logger.error({ err }, "Failed to record brute force attempt"));
      return res.status(401).json({ error: msg });
    }
    if (msg === "Email not verified") {
      return res.status(403).json({ error: msg, needsVerification: true });
    }
    return res.status(500).json({ error: msg });
  }
}

export async function adminLoginController(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const bfKey = `admin-login:${email.toLowerCase()}:${ip}`;

    const blocked = await isBlocked(bfKey);
    if (blocked) {
      logger.warn({ email, ip }, "Blocked admin login attempt (brute force)");
      return res.status(429).json({ error: "Too many attempts. Try again later." });
    }

    const result = await adminLogin(email.toLowerCase(), password);
    await clearAttempts(bfKey);
    setAuthCookies(res, result);
    return res.json(result);
  } catch (error: any) {
    const cause = error?.cause?.message ?? "";
    const msg = error instanceof Error ? error.message : "Admin login failed";
    logger.error({ err: msg, cause, query: (error as any)?.query?.slice(0, 60) }, "Admin login failed");
    if (msg === "Invalid email or password") {
      const email = req.body.email?.toLowerCase() ?? "unknown";
      const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
      recordFailedAttempt(`admin-login:${email}:${ip}`).catch((err) => logger.error({ err }, "Failed to record admin brute force attempt"));
      return res.status(401).json({ error: msg });
    }
    return res.status(500).json({ error: msg });
  }
}

export async function logoutController(req: Request, res: Response) {
  try {
    // Blacklist the current JWT so it can't be used again
    if (req.tokenJti) {
      await blacklistToken(req.tokenJti).catch((err) => logger.error({ err }, "Token blacklist failed"));
    }
    if (req.user?.id) {
      await revokeAllUserRefreshTokens(req.user.id).catch((err) => logger.error({ err }, "Revoke refresh tokens failed"));
    }
    const cookies = clearAuthCookies();
    for (const [name, val, opts] of cookies) {
      res.cookie(name, val, opts);
    }
    return res.json({ message: "Logged out" });
  } catch {
    return res.status(500).json({ error: "Logout failed" });
  }
}

export async function meController(req: Request, res: Response) {
  try {
    if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
    const user = await findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    // Authoritative source: JWT payload (set at login) overrides DB values.
    // Prevents stale/incorrect DB data from breaking admin access.
    (user as { plan: string }).plan = req.user.plan ?? user.plan;
    (user as any).isAdmin = req.user.isAdmin ?? user.plan === "admin";
    // Fallback: if storeUsersTable had no entry but JWT has storeId (e.g. adminLogin
    // uses storesTable.userId directly), look up the store slug.
    if (!user.storeSlug && req.user.storeId) {
      const [store] = await db
        .select({ slug: storesTable.slug })
        .from(storesTable)
        .where(eq(storesTable.id, req.user.storeId))
        .limit(1);
      if (store) {
        (user as any).storeSlug = store.slug;
        if (!user.storeId) (user as any).storeId = req.user.storeId;
      }
    }
    return res.json({ user });
  } catch {
    return res.status(500).json({ error: "Failed to fetch current user" });
  }
}

export async function refreshController(req: Request, res: Response) {
  try {
    let refreshToken = req.body.refreshToken;
    if (!refreshToken) {
      refreshToken = req.cookies?.[REFRESH_COOKIE];
    }
    if (!refreshToken || refreshToken.length < 16) {
      return res.status(401).json({ error: "Invalid refresh token" });
    }
    const result = await refreshAccessToken(refreshToken);
    setAuthCookies(res, result);
    return res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to refresh token";
    if (msg === "Invalid refresh token") return res.status(401).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function forgotPasswordController(req: Request, res: Response) {
  const { email } = req.body;
  const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const bfKey = `forgot-pw:${email.toLowerCase()}:${ip}`;

  try {

    const blocked = await isBlocked(bfKey);
    if (blocked) {
      return res.status(429).json({ error: "Too many requests. Try again later." });
    }

    const result = await requestPasswordReset(email.toLowerCase());
    return res.json(result);
  } catch {
    recordFailedAttempt(bfKey).catch((err) => logger.error({ err }, "Failed to record brute force in password reset"));
    return res.status(500).json({ error: "Failed to start password reset" });
  }
}

export async function resetPasswordController(req: Request, res: Response) {
  try {
    const { token, newPassword } = req.body;
    const result = await resetPassword(token, newPassword);
    return res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to reset password";
    if (msg === "Invalid or expired reset token") return res.status(400).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function updateProfileController(req: Request, res: Response) {
  try {
    if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
    const result = await updateProfile(req.user.id, {
      name: req.body.name,
      email: req.body.email?.toLowerCase(),
    });
    return res.json({ user: result });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to update profile";
    if (msg === "Email already exists") return res.status(409).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function changePasswordController(req: Request, res: Response) {
  try {
    if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
    const result = await changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
    return res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to change password";
    if (msg === "Current password is incorrect") return res.status(400).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function verifyEmailController(req: Request, res: Response) {
  try {
    const { token } = req.body;
    if (!token || typeof token !== "string" || token.length < 16) {
      return res.status(400).json({ error: "Invalid verification token" });
    }
    const result = await verifyEmail(token);
    return res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to verify email";
    if (msg.includes("Invalid or expired")) return res.status(400).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function resendVerificationController(req: Request, res: Response) {
  try {
    if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
    const result = await resendVerificationEmail(req.user.id);
    return res.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to resend verification email";
    if (msg === "Email already verified") return res.status(400).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}

export async function publicResendVerificationController(req: Request, res: Response) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase()))
      .limit(1);

    if (!user) {
      return res.json({ message: "If the email exists, a verification link has been sent" });
    }

    if (user.emailVerified) {
      return res.json({ message: "Email already verified" });
    }

    const result = await sendVerificationEmail(user.id, user.email);
    return res.json({ message: "If the email exists, a verification link has been sent" });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to resend verification email";
    return res.status(500).json({ error: msg });
  }
}
