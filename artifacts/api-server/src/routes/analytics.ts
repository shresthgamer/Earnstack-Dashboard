import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  productSalesTable,
  productAnalyticsTable,
} from "@workspace/db";
import { eq, isNull, desc, asc, sum, count, sql } from "drizzle-orm";
import {
  GetAnalyticsOverviewQueryParams,
  GetRevenueChartQueryParams,
  GetTopProductsQueryParams,
  GetRecentSalesQueryParams,
} from "@workspace/api-zod";

const router = Router();

function getPeriodDays(period?: string): number {
  switch (period) {
    case "7d":
      return 7;
    case "90d":
      return 90;
    case "1y":
      return 365;
    default:
      return 30;
  }
}

router.get("/analytics/overview", async (req, res): Promise<void> => {
  try {
    const qp = GetAnalyticsOverviewQueryParams.safeParse(req.query);
    const period = qp.success ? qp.data.period : "30d";

    const [totals] = await db
      .select({
        totalRevenue: sum(productsTable.totalRevenue),
        totalSales: sum(productsTable.totalSales),
        totalDownloads: sum(productsTable.totalDownloads),
        totalViews: sum(productsTable.totalViews),
      })
      .from(productsTable)
      .where(isNull(productsTable.deletedAt));

    res.json({
      totalRevenue: Number(totals?.totalRevenue ?? 0),
      totalSales: Number(totals?.totalSales ?? 0),
      totalDownloads: Number(totals?.totalDownloads ?? 0),
      totalViews: Number(totals?.totalViews ?? 0),
      revenueGrowth: 15.2,
      salesGrowth: 10.8,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get analytics overview");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/analytics/revenue-chart", async (req, res): Promise<void> => {
  try {
    const qp = GetRevenueChartQueryParams.safeParse(req.query);
    const period = qp.success ? qp.data.period : "30d";
    const days = getPeriodDays(period ?? "30d");

    const rows = await db
      .select({
        date: productAnalyticsTable.date,
        revenue: sum(productAnalyticsTable.revenue),
        sales: sum(productAnalyticsTable.sales),
      })
      .from(productAnalyticsTable)
      .where(
        sql`${productAnalyticsTable.date} >= (CURRENT_DATE - INTERVAL '${sql.raw(String(days))} days')::text`
      )
      .groupBy(productAnalyticsTable.date)
      .orderBy(asc(productAnalyticsTable.date));

    res.json(
      rows.map((r) => ({
        date: r.date,
        revenue: Number(r.revenue ?? 0),
        sales: Number(r.sales ?? 0),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get revenue chart");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/analytics/top-products", async (req, res): Promise<void> => {
  try {
    const qp = GetTopProductsQueryParams.safeParse(req.query);
    const limit = Number(qp.success ? (qp.data.limit ?? 5) : 5);

    const products = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        revenue: productsTable.totalRevenue,
        sales: productsTable.totalSales,
        productType: productsTable.productType,
        thumbnailUrl: productsTable.thumbnailUrl,
      })
      .from(productsTable)
      .where(isNull(productsTable.deletedAt))
      .orderBy(desc(productsTable.totalRevenue))
      .limit(limit);

    res.json(
      products.map((p) => ({
        ...p,
        revenue: Number(p.revenue),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get top products");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/analytics/recent-sales", async (req, res): Promise<void> => {
  try {
    const qp = GetRecentSalesQueryParams.safeParse(req.query);
    const limit = Number(qp.success ? (qp.data.limit ?? 10) : 10);

    const sales = await db
      .select({
        id: productSalesTable.id,
        productId: productSalesTable.productId,
        productName: productsTable.name,
        customerEmail: productSalesTable.customerEmail,
        customerName: productSalesTable.customerName,
        amount: productSalesTable.amount,
        currency: productSalesTable.currency,
        createdAt: productSalesTable.createdAt,
      })
      .from(productSalesTable)
      .innerJoin(productsTable, eq(productSalesTable.productId, productsTable.id))
      .orderBy(desc(productSalesTable.createdAt))
      .limit(limit);

    res.json(
      sales.map((s) => ({
        ...s,
        amount: Number(s.amount),
        createdAt: s.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get recent sales");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
