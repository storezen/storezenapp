import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { eq, and, or } from "drizzle-orm";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { logger } from "../lib/logger";
import { emitUserEvent } from "./eventBus";
import { sendPasswordResetEmail, sendEmailVerificationEmail } from "../lib/email";
import { blacklistToken } from "./jwt-blacklist.service";
import { createStripeCustomer } from "./billing.service";
import { db, storesTable, usersTable, storeUsersTable, cmsPagesTable, storePagesTable } from "../db";
import { DEFAULT_HOME_PAGE } from "../lib/home-page";
import {
  createRefreshToken,
  findValidRefreshToken,
  revokeRefreshToken,
  createPasswordResetToken,
  findValidPasswordResetToken,
  markPasswordResetTokenUsed,
  updateUserPassword,
  setEmailVerified,
  setEmailVerificationToken,
  findUserByVerificationToken,
} from "../repositories/auth.repository";

export type AuthPayload = {
  userId: string;
  email: string;
  storeId: string | null;
  role: "owner" | "admin" | "manager" | "viewer" | null;
  plan: string | null;
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is required");
  return secret;
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function generateToken(payload: AuthPayload) {
  return jwt.sign(
    { ...payload, jti: randomUUID(), iss: "storezen", aud: "storezen-api" },
    getJwtSecret(),
    { expiresIn: "7d", algorithm: "HS256" },
  );
}

export function verifyToken(token: string) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"], issuer: "storezen", audience: "storezen-api" }) as AuthPayload & { jti: string };
}

function hashOpaqueToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function issueRefreshToken(userId: string) {
  const raw = randomBytes(48).toString("hex");
  const tokenHash = hashOpaqueToken(raw);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await createRefreshToken(userId, tokenHash, expiresAt);

  return raw;
}

export async function register(name: string, email: string, password: string) {
  const hashed = await bcrypt.hash(password, 10);

  const result = await db.transaction(async (tx) => {
    // 1. Check duplicate email inside transaction
    const [existing] = await tx
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    if (existing) throw new Error("Email already exists");

    // 2. Create user
    const userId = randomUUID();
    const [user] = await tx
      .insert(usersTable)
      .values({ id: userId, name, email, password: hashed })
      .returning();

    // 3. Generate unique slug
    const baseSlug = slugify(name) || "store";
    let finalSlug = baseSlug;
    let counter = 1;
    while (true) {
      const [existingStore] = await tx
        .select()
        .from(storesTable)
        .where(eq(storesTable.slug, finalSlug))
        .limit(1);
      if (!existingStore) break;
      counter += 1;
      finalSlug = `${baseSlug}-${counter}`;
    }

    // 4. Create store
    const storeId = randomUUID();
    const [store] = await tx
      .insert(storesTable)
      .values({
        id: storeId,
        userId: user.id,
        name: `${name}'s Store`,
        slug: finalSlug,
      })
      .returning();

    // 5. Link user to store as owner
    await tx.insert(storeUsersTable).values({
      id: randomUUID(),
      userId: user.id,
      storeId: store.id,
      role: "owner",
      status: "active",
      joinedAt: new Date(),
    });

    // 6. Seed CMS default homepage page
    const pageId = randomUUID();
    await tx.insert(cmsPagesTable).values({
      id: pageId,
      storeId: store.id,
      title: "Homepage",
      slug: "homepage",
      kind: "homepage",
      layout: DEFAULT_HOME_PAGE.blocks,
      isPublished: true,
    });

    // 7. Seed store_pages for backward compat with existing renderers
    await tx.insert(storePagesTable).values({
      id: randomUUID(),
      storeId: store.id,
      homeBlocks: DEFAULT_HOME_PAGE,
    });

    return { user, store };
  });

  // Create Stripe customer (non-blocking)
  createStripeCustomer({ id: result.user.id, name: result.user.name, email: result.user.email }).catch((err) => logger.error({ err }, "Stripe customer creation failed"));

  // Send verification email (non-blocking)
  sendVerificationEmail(result.user.id, result.user.email).catch((err) => logger.error({ err }, "Verification email send failed"));

  // Tokens outside transaction (no DB risk)
  const token = generateToken({
    userId: result.user.id,
    email: result.user.email,
    storeId: result.store.id,
    role: "owner",
    plan: result.user.plan ?? null,
  });

  const refreshToken = await issueRefreshToken(result.user.id);

  return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      storeId: result.store.id,
      storeSlug: result.store.slug,
      role: "owner",
    },
    token,
    refreshToken,
  };
}

export async function login(email: string, password: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    throw new Error("Invalid email or password");
  }

  // Gate unverified emails (explicit false, not null — backward compatible with existing users)
  if (user.emailVerified === false) {
    throw new Error("Email not verified");
  }

  // Get user's first active store
  const [storeUser] = await db
    .select()
    .from(storeUsersTable)
    .where(and(eq(storeUsersTable.userId, user.id), eq(storeUsersTable.status, "active")))
    .orderBy(storeUsersTable.joinedAt)
    .limit(1);

  const storeId = storeUser?.storeId || null;
  const role = storeUser?.role || null;

  const token = generateToken({
    userId: user.id,
    email: user.email,
    storeId,
    role: role as AuthPayload["role"],
    plan: user.plan ?? null,
  });

  const refreshToken = await issueRefreshToken(user.id);

  let storeSlug: string | undefined;
  if (storeId) {
    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
    storeSlug = store?.slug;
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      storeId,
      storeSlug,
      role,
      plan: user.plan,
    },
    token,
    refreshToken,
  };
}

export async function refreshAccessToken(refreshToken: string) {
  const tokenHash = hashOpaqueToken(refreshToken);

  const storedToken = await findValidRefreshToken(tokenHash);
  if (!storedToken) {
    throw new Error("Invalid refresh token");
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, storedToken.userId))
    .limit(1);

  if (!user) {
    throw new Error("Invalid refresh token");
  }

  // Get user's store role
  const [storeUser] = await db
    .select()
    .from(storeUsersTable)
    .where(and(eq(storeUsersTable.userId, user.id), eq(storeUsersTable.status, "active")))
    .limit(1);

  const storeId = storeUser?.storeId || null;
  const role = storeUser?.role || null;

  const token = generateToken({
    userId: user.id,
    email: user.email,
    storeId,
    role: role as AuthPayload["role"],
    plan: user.plan ?? null,
  });

  // Issue new refresh token (rotation)
  const newRefreshToken = await issueRefreshToken(user.id);

  // Revoke old one
  await revokeRefreshToken(storedToken.id);

  return { token, refreshToken: newRefreshToken };
}

export async function requestPasswordReset(email: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user) {
    // Don't reveal if email exists
    return { message: "If the email exists, a reset link has been sent" };
  }

  const raw = randomBytes(32).toString("hex");
  const tokenHash = hashOpaqueToken(raw);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await createPasswordResetToken(user.id, tokenHash, expiresAt);

  // Queue via event bus (with retry)
  emitUserEvent("password_reset_requested", user.id, {
    email: user.email,
    resetToken: raw,
    storeId: user.id,
  });

  // Also send directly as synchronous fallback
  sendPasswordResetEmail(user.email, raw).then((result) => {
    if (!result.sent) {
      logger.warn({ userId: user.id, error: result.error }, "Password reset email fallback failed");
    }
  });

  return { message: "If the email exists, a reset link has been sent" };
}

export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = hashOpaqueToken(token);

  const storedToken = await findValidPasswordResetToken(tokenHash);
  if (!storedToken) {
    throw new Error("Invalid or expired reset token");
  }

  const hashed = await bcrypt.hash(newPassword, 10);
  await updateUserPassword(storedToken.userId, hashed);
  await markPasswordResetTokenUsed(storedToken.id);

  return { message: "Password has been reset successfully" };
}

/** Dedicated admin login — no store context needed, validates plan="admin" */
export async function adminLogin(email: string, password: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.email, email), eq(usersTable.plan, "admin")))
    .limit(1);

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    throw new Error("Invalid email or password");
  }

  // Check if admin owns a store
  const [store] = await db
    .select({ id: storesTable.id })
    .from(storesTable)
    .where(eq(storesTable.userId, user.id))
    .limit(1);

  const storeId = store?.id ?? null;

  const token = generateToken({
    userId: user.id,
    email: user.email,
    storeId,
    role: storeId ? "owner" : null,
    plan: "admin",
  });

  const refreshToken = await issueRefreshToken(user.id);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      plan: "admin",
      isAdmin: true,
      storeId,
    },
    token,
    refreshToken,
  };
}

export async function updateProfile(userId: string, data: { name?: string; email?: string }) {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, data.email ?? ""))
    .limit(1);

  if (existing && existing.id !== userId) {
    throw new Error("Email already exists");
  }

  const updateData: Record<string, string> = {};
  if (data.name) updateData.name = data.name;
  if (data.email) updateData.email = data.email;

  if (Object.keys(updateData).length === 0) {
    throw new Error("Nothing to update");
  }

  const [user] = await db
    .update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, userId))
    .returning({ id: usersTable.id, name: usersTable.name, email: usersTable.email });

  return user;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    throw new Error("User not found");
  }

  const ok = await bcrypt.compare(currentPassword, user.password);
  if (!ok) {
    throw new Error("Current password is incorrect");
  }

  const hashed = await bcrypt.hash(newPassword, 10);
  await updateUserPassword(userId, hashed);

  return { message: "Password changed successfully" };
}

export async function sendVerificationEmail(userId: string, email: string) {
  const raw = randomBytes(32).toString("hex");
  const tokenHash = hashOpaqueToken(raw);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await setEmailVerificationToken(userId, tokenHash, expiresAt);

  const result = await sendEmailVerificationEmail(email, raw);
  if (!result.sent) {
    logger.warn({ userId, email, error: result.error }, "Failed to send verification email");
  }
  return result;
}

export async function verifyEmail(token: string) {
  const tokenHash = hashOpaqueToken(token);
  const user = await findUserByVerificationToken(tokenHash);
  if (!user) {
    throw new Error("Invalid or expired verification token");
  }

  await setEmailVerified(user.id);
  return { message: "Email verified successfully" };
}

export async function resendVerificationEmail(userId: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    throw new Error("User not found");
  }

  if (user.emailVerified) {
    throw new Error("Email already verified");
  }

  return sendVerificationEmail(user.id, user.email);
}
