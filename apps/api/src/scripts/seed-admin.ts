import path from "node:path";
import { existsSync, readFileSync } from "node:fs";

// Load .env manually BEFORE static imports
const envPath = path.resolve(process.cwd(), ".env");
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const bcrypt = await import("bcrypt").then((m) => m.default);
const { eq } = await import("drizzle-orm");
const { randomUUID } = await import("node:crypto");
const { db, storesTable, usersTable } = await import("../db");

async function run() {
  const adminName = process.env.SEED_ADMIN_NAME ?? "Admin";
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || "";

  if (!adminEmail || !adminPassword) {
    throw new Error("SEED_ADMIN_EMAIL (or ADMIN_EMAIL) and SEED_ADMIN_PASSWORD (or ADMIN_PASSWORD) are required");
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, adminEmail)).limit(1);
  if (existing) {
    console.log("Admin already exists:", adminEmail);
    return;
  }

  const hashed = await bcrypt.hash(adminPassword, 10);
  const [user] = await db
    .insert(usersTable)
    .values({
      name: adminName,
      email: adminEmail,
      password: hashed,
      plan: "admin",
    })
    .returning();

  const baseSlug = adminName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "admin-store";
  const [store] = await db
    .insert(storesTable)
    .values({
      id: randomUUID(),
      userId: user.id,
      name: `${adminName}'s Store`,
      slug: `${baseSlug}-${Date.now().toString().slice(-6)}`,
    })
    .returning();

  console.log("Seeded admin user:", user.email);
  console.log("Created store:", store.slug);
}

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
