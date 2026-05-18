import { Router } from "express";
import { db, ordersTable, productsTable } from "../db";
import { and, eq, gte, lte, sql } from "drizzle-orm";

const router = Router();

const dayStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ── Sales Report ────────────────────────────────────────────────────────────

router.get("/sales", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const days = Math.min(90, Math.max(1, Number(req.query.days) || 30));
    const since = daysAgo(days);

    const rows = await db
      .select({
        day: sql<string>`to_char(${ordersTable.createdAt}, 'YYYY-MM-DD')`,
        orders: sql<number>`count(*)::int`,
        revenue: sql<string>`coalesce(sum(${ordersTable.total}), 0)::text`,
        items: sql<number>`coalesce(sum((select count(*) from jsonb_array_elements(${ordersTable.items}))), 0)::int`,
      })
      .from(ordersTable)
      .where(and(eq(ordersTable.storeId, storeId), gte(ordersTable.createdAt, since)))
      .groupBy(sql`1`)
      .orderBy(sql`1`);

    const totals = {
      orders: rows.reduce((s, r) => s + r.orders, 0),
      revenue: rows.reduce((s, r) => s + Number(r.revenue), 0),
      items: rows.reduce((s, r) => s + r.items, 0),
    };

    return res.json({ days, rows, totals });
  } catch { return res.status(500).json({ error: "Failed to load sales report" }); }
});

// ── Sales CSV Export ────────────────────────────────────────────────────────

router.get("/sales/csv", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });
    const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
    const since = daysAgo(days);

    const orders = await db
      .select()
      .from(ordersTable)
      .where(and(eq(ordersTable.storeId, storeId), gte(ordersTable.createdAt, since)))
      .orderBy(ordersTable.createdAt);

    const header = ["Order ID", "Date", "Customer", "Phone", "City", "Items", "Subtotal", "Delivery Fee", "Discount", "Total", "Payment", "Status"];
    const lines = [header.map((h) => `"${h}"`).join(",")];
    for (const o of orders) {
      lines.push([
        o.id, o.createdAt?.toISOString?.() ?? "", o.customerName, o.customerPhone, o.customerCity,
        String((o.items as any[])?.length ?? 0), String(o.subtotal), String(o.deliveryFee), String(o.discount), String(o.total),
        o.paymentMethod, o.orderStatus,
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    }

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=sales-report-${days}d.csv`);
    return res.status(200).send(lines.join("\n"));
  } catch { return res.status(500).json({ error: "Failed to export report" }); }
});

// ── Product Performance Report ─────────────────────────────────────────────

router.get("/products", async (req, res) => {
  try {
    const storeId = req.tenant?.storeId;
    if (!storeId) return res.status(400).json({ error: "No store context" });

    const products = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        price: productsTable.price,
        stock: productsTable.stock,
        salesCount: sql<number>`coalesce((select count(*)::int from ${ordersTable}, jsonb_array_elements(${ordersTable.items}) as item where item->>'productId' = ${productsTable.id} and ${ordersTable.storeId} = ${storeId}), 0)`,
        revenue: sql<string>`coalesce((select sum((item->>'lineTotal')::numeric)::text from ${ordersTable}, jsonb_array_elements(${ordersTable.items}) as item where item->>'productId' = ${productsTable.id} and ${ordersTable.storeId} = ${storeId}), '0')`,
      })
      .from(productsTable)
      .where(eq(productsTable.storeId, storeId))
      .orderBy(sql`revenue desc`);

    return res.json({ products });
  } catch { return res.status(500).json({ error: "Failed to load product report" }); }
});

export default router;
