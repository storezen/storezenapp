import path from "node:path";
import { existsSync, readFileSync } from "node:fs";

// Load .env manually before static imports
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
const { eq, sql } = await import("drizzle-orm");
const { randomUUID } = await import("node:crypto");
const { logger } = await import("../lib/logger");
const { db, pool, productsTable, storesTable, storeUsersTable, usersTable } = await import("./index");

const SALT_ROUNDS = 10;

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

async function countStores(): Promise<number> {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(storesTable);
  return Number(row?.n ?? 0);
}

/** Ensures admin user exists with correct password from env. Creates or updates. */
export async function ensureAdminUser() {
  const email = (process.env.ADMIN_EMAIL ?? "admin@storezen.com").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD ?? "Google.com@143";
  const name = "Platform Admin";

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);

  // Check if admin exists
  let existing: any;
  try {
    [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  } catch (queryErr: any) {
    const cause = queryErr?.cause?.message ?? queryErr?.message ?? "unknown";
    logger.error({ err: cause, email }, "ensureAdminUser: SELECT failed — users table may not exist");
    throw queryErr;
  }

  if (existing) {
    try {
      const [{ password: storedPw }] = await db
        .select({ password: usersTable.password })
        .from(usersTable)
        .where(eq(usersTable.email, email))
        .limit(1);

      const match = await bcrypt.compare(password, storedPw);
      if (!match) {
        await db.update(usersTable).set({ password: hashed, plan: "admin" }).where(eq(usersTable.email, email));
        logger.info({ email }, "Admin password updated");
      }
    } catch (updateErr: any) {
      logger.error({ err: updateErr?.cause?.message ?? updateErr?.message, email }, "ensureAdminUser: update failed");
      throw updateErr;
    }
    return existing;
  }

  try {
    const [user] = await db
      .insert(usersTable)
      .values({ name, email, password: hashed, plan: "admin" })
      .returning();
    logger.info({ email }, "Admin user created");
    return user;
  } catch (insertErr: any) {
    logger.error({ err: insertErr?.cause?.message ?? insertErr?.message, email }, "ensureAdminUser: insert failed");
    throw insertErr;
  }
}

/** Creates a demo store with products for testing */
export async function seedDemoStore(storeName = "Demo Store") {
  const storeSlug = slugify(storeName);

  // Create store
  const [store] = await db
    .insert(storesTable)
    .values({ id: randomUUID(), userId: "seed", name: storeName, slug: storeSlug })
    .onConflictDoNothing()
    .returning();

  if (!store) {
    logger.warn("Demo store already exists, skipping");
    return;
  }

  // Create sample products
  const products = [
    { name: "Classic T-Shirt", price: 2499, stock: 50, category: "Apparel" },
    { name: "Wireless Earbuds", price: 4999, stock: 30, category: "Electronics" },
    { name: "Leather Wallet", price: 1999, stock: 100, category: "Accessories" },
    { name: "Canvas Sneakers", price: 5999, stock: 40, category: "Footwear" },
    { name: "Stainless Bottle", price: 1499, stock: 75, category: "Home & Living" },
    { name: "Desk Lamp", price: 3499, stock: 25, category: "Home & Living" },
    { name: "Yoga Mat", price: 2999, stock: 60, category: "Sports" },
    { name: "Notebook Set", price: 899, stock: 200, category: "Stationery" },
    { name: "Phone Case", price: 1299, stock: 150, category: "Accessories" },
    { name: "Ceramic Mug", price: 1199, stock: 80, category: "Home & Living" },
  ];

  // Link admin user to store via userId + store_users
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@storezen.com").toLowerCase().trim();
  const [adminUser] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, adminEmail))
    .limit(1);
  if (adminUser) {
    await db.update(storesTable).set({ userId: adminUser.id }).where(eq(storesTable.id, store.id));
    await db.insert(storeUsersTable).values({
      id: randomUUID(),
      storeId: store.id,
      userId: adminUser.id,
      role: "owner",
      status: "active",
    }).onConflictDoNothing();
  }

  for (const p of products) {
    await db.insert(productsTable).values({
      id: randomUUID(),
      storeId: store.id,
      name: p.name,
      slug: slugify(p.name) + "-" + Date.now().toString().slice(-6),
      price: String(p.price),
      stock: p.stock,
      category: p.category,
      images: [],
      isActive: true,
    });
  }

  logger.info({ store: storeSlug, products: products.length }, "Demo store seeded");
}

/** Idempotent seed — ensures admin + demo store */
export async function seedDatabase() {
  await ensureAdminUser();
  const existing = await countStores();
  if (existing > 0) {
    logger.warn({ stores: existing }, "Database already has data. Skipping demo seed.");
    return;
  }
  await seedDemoStore();
}

/** CLI runner */
async function main() {
  const existing = await countStores();
  if (existing > 0) {
    logger.warn({ stores: existing }, "Database already has data. Skipping seed.");
    logger.info("Use db:seed:reset to wipe and reseed (if available).");
    return;
  }

  await ensureAdminUser();
  await seedDemoStore();

  logger.info("Seed complete");
}

// Run as CLI
const isCli = process.argv[1]?.includes("seed.ts");
if (isCli) {
  main()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
