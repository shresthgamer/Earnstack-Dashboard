import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  categoriesTable,
  productFilesTable,
  productAnalyticsTable,
  productSalesTable,
} from "@workspace/db";
import { eq, and, isNull, like, desc, asc, sql, count, sum, inArray } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  ListProductsQueryParams,
  FetchProductAnalyticsParams,
  ListProductFilesParams,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  PublishProductParams,
  DeleteProductFileParams,
  UploadProductFileBody,
} from "@workspace/api-zod";
import path from "path";
import fs from "fs";

const router = Router();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

function buildWhereClause(params: {
  status?: string;
  category?: string;
  search?: string;
}) {
  const conditions = [isNull(productsTable.deletedAt)];
  if (params.status && params.status !== "all") {
    conditions.push(eq(productsTable.status, params.status as "draft" | "published" | "scheduled"));
  }
  if (params.category) {
    conditions.push(eq(productsTable.categoryId, params.category));
  }
  if (params.search) {
    conditions.push(like(productsTable.name, `%${params.search}%`));
  }
  return and(...conditions);
}

router.get("/products/dashboard-stats", async (req, res): Promise<void> => {
  try {
    const [totals] = await db
      .select({
        totalProducts: count(),
        totalSales: sum(productsTable.totalSales),
        totalDownloads: sum(productsTable.totalDownloads),
        totalRevenue: sum(productsTable.totalRevenue),
      })
      .from(productsTable)
      .where(isNull(productsTable.deletedAt));

    const [statusBreakdown] = await db
      .select({
        publishedProducts: sql<number>`count(*) filter (where status = 'published')`,
        draftProducts: sql<number>`count(*) filter (where status = 'draft')`,
        scheduledProducts: sql<number>`count(*) filter (where status = 'scheduled')`,
      })
      .from(productsTable)
      .where(isNull(productsTable.deletedAt));

    const totalRevenue = Number(totals?.totalRevenue ?? 0);
    const totalSales = Number(totals?.totalSales ?? 0);
    const totalViews = 0;

    res.json({
      totalProducts: Number(totals?.totalProducts ?? 0),
      publishedProducts: Number(statusBreakdown?.publishedProducts ?? 0),
      draftProducts: Number(statusBreakdown?.draftProducts ?? 0),
      scheduledProducts: Number(statusBreakdown?.scheduledProducts ?? 0),
      totalRevenue,
      totalSales,
      totalDownloads: Number(totals?.totalDownloads ?? 0),
      conversionRate: totalViews > 0 ? (totalSales / totalViews) * 100 : 0,
      revenueGrowth: 12.5,
      salesGrowth: 8.3,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/products", async (req, res): Promise<void> => {
  try {
    const queryResult = ListProductsQueryParams.safeParse(req.query);
    const params = queryResult.success ? queryResult.data : {};

    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 20);
    const offset = (page - 1) * limit;

    const where = buildWhereClause({
      status: params.status,
      category: params.category ?? undefined,
      search: params.search ?? undefined,
    });

    const orderBy =
      params.sortBy === "revenue"
        ? params.sortOrder === "asc"
          ? asc(productsTable.totalRevenue)
          : desc(productsTable.totalRevenue)
        : params.sortBy === "sales"
        ? params.sortOrder === "asc"
          ? asc(productsTable.totalSales)
          : desc(productsTable.totalSales)
        : params.sortBy === "name"
        ? params.sortOrder === "asc"
          ? asc(productsTable.name)
          : desc(productsTable.name)
        : desc(productsTable.createdAt);

    const [products, [{ total }]] = await Promise.all([
      db
        .select({
          product: productsTable,
          categoryName: categoriesTable.name,
        })
        .from(productsTable)
        .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
        .where(where)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset),
      db
        .select({ total: count() })
        .from(productsTable)
        .where(where),
    ]);

    const mapped = products.map(({ product, categoryName }) => ({
      ...product,
      price: product.price ? Number(product.price) : null,
      compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
      totalRevenue: Number(product.totalRevenue),
      categoryName: categoryName ?? null,
      publishedAt: product.publishedAt?.toISOString() ?? null,
      scheduledAt: product.scheduledAt?.toISOString() ?? null,
      deletedAt: product.deletedAt?.toISOString() ?? null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      conversionRate: product.totalViews > 0 ? (product.totalSales / product.totalViews) * 100 : 0,
    }));

    res.json({ products: mapped, total: Number(total), page, limit });
  } catch (err) {
    req.log.error({ err }, "Failed to list products");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/products", async (req, res): Promise<void> => {
  try {
    const bodyResult = CreateProductBody.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: "Invalid request body", details: bodyResult.error.issues });
      return;
    }
    const data = bodyResult.data;

    const slug = data.slug ?? slugify(data.name);

    const [product] = await db
      .insert(productsTable)
      .values({
        name: data.name,
        subtitle: data.subtitle ?? null,
        description: data.description ?? null,
        categoryId: data.categoryId ?? null,
        tags: data.tags ?? [],
        thumbnailUrl: data.thumbnailUrl ?? null,
        status: (data.status as "draft" | "published" | "scheduled") ?? "draft",
        productType: (data.productType as any) ?? "digital_download",
        pricingType: (data.pricingType as any) ?? "one_time",
        price: data.price != null ? String(data.price) : null,
        compareAtPrice: data.compareAtPrice != null ? String(data.compareAtPrice) : null,
        currency: data.currency ?? "USD",
        deliveryType: data.deliveryType ?? null,
        downloadLimit: data.downloadLimit ?? null,
        expirationDays: data.expirationDays ?? null,
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null,
        seoKeywords: data.seoKeywords ?? null,
        slug,
        visibility: (data.visibility as any) ?? "public",
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        publishedAt: data.status === "published" ? new Date() : null,
      })
      .returning();

    res.status(201).json({
      ...product,
      price: product.price ? Number(product.price) : null,
      compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
      totalRevenue: Number(product.totalRevenue),
      categoryName: null,
      publishedAt: product.publishedAt?.toISOString() ?? null,
      scheduledAt: product.scheduledAt?.toISOString() ?? null,
      deletedAt: product.deletedAt?.toISOString() ?? null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      conversionRate: 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/products/:id", async (req, res): Promise<void> => {
  try {
    const paramsResult = GetProductParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    const [result] = await db
      .select({
        product: productsTable,
        categoryName: categoriesTable.name,
      })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
      .where(and(eq(productsTable.id, paramsResult.data.id), isNull(productsTable.deletedAt)));

    if (!result) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const { product, categoryName } = result;
    res.json({
      ...product,
      price: product.price ? Number(product.price) : null,
      compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
      totalRevenue: Number(product.totalRevenue),
      categoryName: categoryName ?? null,
      publishedAt: product.publishedAt?.toISOString() ?? null,
      scheduledAt: product.scheduledAt?.toISOString() ?? null,
      deletedAt: product.deletedAt?.toISOString() ?? null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      conversionRate: product.totalViews > 0 ? (product.totalSales / product.totalViews) * 100 : 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/products/:id", async (req, res): Promise<void> => {
  try {
    const paramsResult = UpdateProductParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    const bodyResult = UpdateProductBody.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: "Invalid body", details: bodyResult.error.issues });
      return;
    }

    const data = bodyResult.data;
    const updateData: Record<string, unknown> = {};

    if (data.name !== undefined && data.name !== null) updateData.name = data.name;
    if (data.subtitle !== undefined) updateData.subtitle = data.subtitle;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.thumbnailUrl !== undefined) updateData.thumbnailUrl = data.thumbnailUrl;
    if (data.status !== undefined && data.status !== null) updateData.status = data.status;
    if (data.productType !== undefined && data.productType !== null) updateData.productType = data.productType;
    if (data.pricingType !== undefined && data.pricingType !== null) updateData.pricingType = data.pricingType;
    if (data.price !== undefined) updateData.price = data.price != null ? String(data.price) : null;
    if (data.compareAtPrice !== undefined) updateData.compareAtPrice = data.compareAtPrice != null ? String(data.compareAtPrice) : null;
    if (data.currency !== undefined && data.currency !== null) updateData.currency = data.currency;
    if (data.deliveryType !== undefined) updateData.deliveryType = data.deliveryType;
    if (data.downloadLimit !== undefined) updateData.downloadLimit = data.downloadLimit;
    if (data.expirationDays !== undefined) updateData.expirationDays = data.expirationDays;
    if (data.seoTitle !== undefined) updateData.seoTitle = data.seoTitle;
    if (data.seoDescription !== undefined) updateData.seoDescription = data.seoDescription;
    if (data.seoKeywords !== undefined) updateData.seoKeywords = data.seoKeywords;
    if (data.slug !== undefined && data.slug !== null) updateData.slug = data.slug;
    if (data.visibility !== undefined && data.visibility !== null) updateData.visibility = data.visibility;
    if (data.scheduledAt !== undefined) updateData.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;

    if (data.status === "published") {
      updateData.publishedAt = new Date();
    }

    const [updated] = await db
      .update(productsTable)
      .set(updateData)
      .where(and(eq(productsTable.id, paramsResult.data.id), isNull(productsTable.deletedAt)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const [cat] = data.categoryId
      ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, data.categoryId))
      : [null];

    res.json({
      ...updated,
      price: updated.price ? Number(updated.price) : null,
      compareAtPrice: updated.compareAtPrice ? Number(updated.compareAtPrice) : null,
      totalRevenue: Number(updated.totalRevenue),
      categoryName: cat?.name ?? null,
      publishedAt: updated.publishedAt?.toISOString() ?? null,
      scheduledAt: updated.scheduledAt?.toISOString() ?? null,
      deletedAt: updated.deletedAt?.toISOString() ?? null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      conversionRate: updated.totalViews > 0 ? (updated.totalSales / updated.totalViews) * 100 : 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  try {
    const paramsResult = DeleteProductParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    await db
      .update(productsTable)
      .set({ deletedAt: new Date() })
      .where(and(eq(productsTable.id, paramsResult.data.id), isNull(productsTable.deletedAt)));

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/products/:id/publish", async (req, res): Promise<void> => {
  try {
    const paramsResult = PublishProductParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    const [updated] = await db
      .update(productsTable)
      .set({ status: "published", publishedAt: new Date() })
      .where(and(eq(productsTable.id, paramsResult.data.id), isNull(productsTable.deletedAt)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    res.json({
      ...updated,
      price: updated.price ? Number(updated.price) : null,
      compareAtPrice: updated.compareAtPrice ? Number(updated.compareAtPrice) : null,
      totalRevenue: Number(updated.totalRevenue),
      categoryName: null,
      publishedAt: updated.publishedAt?.toISOString() ?? null,
      scheduledAt: updated.scheduledAt?.toISOString() ?? null,
      deletedAt: updated.deletedAt?.toISOString() ?? null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      conversionRate: 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to publish product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/products/:id/analytics/:period", async (req, res): Promise<void> => {
  try {
    const paramsResult = FetchProductAnalyticsParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    const { id, period } = paramsResult.data;

    const [product] = await db
      .select()
      .from(productsTable)
      .where(and(eq(productsTable.id, id), isNull(productsTable.deletedAt)));

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const rows = await db
      .select()
      .from(productAnalyticsTable)
      .where(eq(productAnalyticsTable.productId, id))
      .orderBy(asc(productAnalyticsTable.date))
      .limit(90);

    const revenueChart = rows.map((r) => ({
      date: r.date,
      revenue: Number(r.revenue),
      sales: r.sales,
    }));

    res.json({
      productId: id,
      revenue: Number(product.totalRevenue),
      sales: product.totalSales,
      downloads: product.totalDownloads,
      views: product.totalViews,
      conversionRate: product.totalViews > 0 ? (product.totalSales / product.totalViews) * 100 : 0,
      revenueChart,
      salesChart: revenueChart,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get product analytics");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/products/:id/files", async (req, res): Promise<void> => {
  try {
    const paramsResult = ListProductFilesParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    const files = await db
      .select()
      .from(productFilesTable)
      .where(eq(productFilesTable.productId, paramsResult.data.id))
      .orderBy(desc(productFilesTable.createdAt));

    res.json(
      files.map((f) => ({
        ...f,
        createdAt: f.createdAt.toISOString(),
        updatedAt: f.updatedAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list product files");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/products/upload", async (req, res): Promise<void> => {
  try {
    const bodyResult = UploadProductFileBody.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: "Invalid request body", details: bodyResult.error.issues });
      return;
    }

    const data = bodyResult.data;
    const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
      ? path.resolve(process.cwd(), "../..")
      : process.cwd();
    const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });

    const ext = path.extname(data.fileName) || ".bin";
    const safeFileName = `${Date.now()}_${Math.random().toString(36).substring(2)}${ext}`;
    const filePath = path.join(uploadsDir, safeFileName);

    const buffer = Buffer.from(data.fileData, "base64");
    fs.writeFileSync(filePath, buffer);

    const [file] = await db
      .insert(productFilesTable)
      .values({
        productId: data.productId,
        fileName: safeFileName,
        originalName: data.fileName,
        fileType: data.fileType,
        fileSize: data.fileSize,
        url: `/api/uploads/${safeFileName}`,
      })
      .returning();

    res.status(201).json({
      ...file,
      createdAt: file.createdAt.toISOString(),
      updatedAt: file.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to upload file");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/products/files/:fileId", async (req, res): Promise<void> => {
  try {
    const paramsResult = DeleteProductFileParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }

    await db
      .delete(productFilesTable)
      .where(eq(productFilesTable.id, paramsResult.data.fileId));

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete file");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
