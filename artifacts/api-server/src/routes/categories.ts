import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable, productsTable } from "@workspace/db";
import { eq, isNull, count } from "drizzle-orm";
import { CreateCategoryBody } from "@workspace/api-zod";

const router = Router();

router.get("/categories", async (req, res): Promise<void> => {
  try {
    const categories = await db
      .select({
        category: categoriesTable,
        productCount: count(productsTable.id),
      })
      .from(categoriesTable)
      .leftJoin(
        productsTable,
        eq(productsTable.categoryId, categoriesTable.id)
      )
      .where(isNull(categoriesTable.deletedAt))
      .groupBy(categoriesTable.id);

    res.json(
      categories.map(({ category, productCount }) => ({
        ...category,
        productCount: Number(productCount),
        createdAt: category.createdAt.toISOString(),
        updatedAt: category.updatedAt.toISOString(),
        deletedAt: category.deletedAt?.toISOString() ?? null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list categories");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/categories", async (req, res): Promise<void> => {
  try {
    const bodyResult = CreateCategoryBody.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: "Invalid request body", details: bodyResult.error.issues });
      return;
    }

    const [category] = await db
      .insert(categoriesTable)
      .values({
        name: bodyResult.data.name,
        description: bodyResult.data.description ?? null,
        icon: bodyResult.data.icon ?? null,
      })
      .returning();

    res.status(201).json({
      ...category,
      productCount: 0,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
      deletedAt: category.deletedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create category");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
