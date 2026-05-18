import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required. Add it to your .env");
}

const local = databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: local ? false : { rejectUnauthorized: process.env.NODE_ENV === "production" },
  connectionTimeoutMillis: Number(process.env.PG_CONNECTION_TIMEOUT_MS ?? 20_000) || 20_000,
  max: Number(process.env.PG_POOL_MAX ?? 25) || 25,
  idleTimeoutMillis: 30000,
  maxUses: 7500,
});

pool.on("error", (err) => {
  console.error("[DB] Unexpected pool error", err);
});

export const db = drizzle(pool, { schema });

export * from "./schema";

