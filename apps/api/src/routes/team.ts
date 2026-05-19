import { Router } from "express";
import { db, pool, storeUsersTable, usersTable } from "../db";
import { requirePermission } from "../middlewares/rbac";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";

const router = Router();

router.get("/", requirePermission("users:read"), async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });

    const members = await db
      .select({
        id: storeUsersTable.id,
        userId: storeUsersTable.userId,
        name: usersTable.name,
        email: usersTable.email,
        role: storeUsersTable.role,
        status: storeUsersTable.status,
        permissions: storeUsersTable.permissions,
        joinedAt: storeUsersTable.joinedAt,
        invitedAt: storeUsersTable.invitedAt,
      })
      .from(storeUsersTable)
      .leftJoin(usersTable, eq(storeUsersTable.userId, usersTable.id))
      .where(eq(storeUsersTable.storeId, storeId))
      .orderBy(storeUsersTable.joinedAt);

    return res.json({ members });
  } catch (err) {
    return res.status(500).json({ error: "Failed to list team members" });
  }
});

router.post("/invite", requirePermission("users:invite"), async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });

    const { email, role } = req.body as { email?: string; role?: string };
    if (!email || !role) return res.status(400).json({ error: "Email and role required" });
    if (!["admin", "manager", "viewer"].includes(role)) return res.status(400).json({ error: "Invalid role" });

    const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!existingUser) return res.status(404).json({ error: "User not found. They must register first." });

    const [existingMember] = await db
      .select()
      .from(storeUsersTable)
      .where(and(eq(storeUsersTable.userId, existingUser.id), eq(storeUsersTable.storeId, storeId)))
      .limit(1);
    if (existingMember) return res.status(409).json({ error: "User is already a member of this store" });

    const insertResult = await pool.query(
      `INSERT INTO store_users (id, user_id, store_id, role, status, joined_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [randomUUID(), existingUser.id, storeId, role, "active", new Date()]
    );

    return res.status(201).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to invite member" });
  }
});

router.put("/:id/role", requirePermission("users:manage"), async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });

    const { role } = req.body as { role?: string };
    if (!role || !["owner", "admin", "manager", "viewer"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    const id = req.params.id as string;
    const [member] = await db
      .select()
      .from(storeUsersTable)
      .where(and(eq(storeUsersTable.id, id), eq(storeUsersTable.storeId, storeId)))
      .limit(1);
    if (!member) return res.status(404).json({ error: "Member not found" });
    if (member.role === "owner") return res.status(403).json({ error: "Cannot change owner role" });

    await pool.query(
      `UPDATE store_users SET role = $1 WHERE id = $2 RETURNING *`,
      [role, member.id]
    );
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update role" });
  }
});

router.delete("/:id", requirePermission("users:remove"), async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });

    const id2 = req.params.id as string;
    const [member] = await db
      .select()
      .from(storeUsersTable)
      .where(and(eq(storeUsersTable.id, id2), eq(storeUsersTable.storeId, storeId)))
      .limit(1);
    if (!member) return res.status(404).json({ error: "Member not found" });
    if (member.role === "owner") return res.status(403).json({ error: "Cannot remove owner" });

    await pool.query(
      `DELETE FROM store_users WHERE id = $1`,
      [member.id]
    );
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to remove member" });
  }
});

export default router;
