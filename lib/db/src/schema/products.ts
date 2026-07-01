import {
  pgTable,
  text,
  integer,
  numeric,
  timestamp,
  uuid,
  boolean,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const categoriesTable = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const productsTable = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    subtitle: text("subtitle"),
    description: text("description"),
    categoryId: uuid("category_id").references(() => categoriesTable.id),
    tags: text("tags").array().notNull().default([]),
    thumbnailUrl: text("thumbnail_url"),
    status: text("status", { enum: ["draft", "published", "scheduled"] })
      .notNull()
      .default("draft"),
    productType: text("product_type", {
      enum: [
        "ebook",
        "pdf",
        "template",
        "digital_download",
        "video_course",
        "audio_product",
        "membership_resource",
        "software",
        "ai_prompt_pack",
        "bundle",
        "other",
      ],
    })
      .notNull()
      .default("digital_download"),
    pricingType: text("pricing_type", {
      enum: ["free", "one_time", "subscription", "payment_plan"],
    })
      .notNull()
      .default("one_time"),
    price: numeric("price", { precision: 10, scale: 2 }),
    compareAtPrice: numeric("compare_at_price", { precision: 10, scale: 2 }),
    currency: text("currency").notNull().default("USD"),
    deliveryType: text("delivery_type"),
    downloadLimit: integer("download_limit"),
    expirationDays: integer("expiration_days"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    seoKeywords: text("seo_keywords"),
    slug: text("slug"),
    visibility: text("visibility", { enum: ["public", "unlisted", "private"] })
      .notNull()
      .default("public"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    totalRevenue: numeric("total_revenue", { precision: 12, scale: 2 })
      .notNull()
      .default("0"),
    totalSales: integer("total_sales").notNull().default(0),
    totalDownloads: integer("total_downloads").notNull().default(0),
    totalViews: integer("total_views").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("products_status_idx").on(t.status),
    index("products_category_id_idx").on(t.categoryId),
    index("products_created_at_idx").on(t.createdAt),
  ]
);

export const productFilesTable = pgTable("product_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  url: text("url"),
  downloadCount: integer("download_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const productAnalyticsTable = pgTable("product_analytics", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  revenue: numeric("revenue", { precision: 10, scale: 2 }).notNull().default("0"),
  sales: integer("sales").notNull().default(0),
  downloads: integer("downloads").notNull().default(0),
  views: integer("views").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const productSalesTable = pgTable("product_sales", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  customerEmail: text("customer_email"),
  customerName: text("customer_name"),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCategorySchema = createInsertSchema(categoriesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categoriesTable.$inferSelect;

export const insertProductSchema = createInsertSchema(productsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  totalRevenue: true,
  totalSales: true,
  totalDownloads: true,
  totalViews: true,
  publishedAt: true,
});
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;

export const insertProductFileSchema = createInsertSchema(productFilesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  downloadCount: true,
});
export type InsertProductFile = z.infer<typeof insertProductFileSchema>;
export type ProductFile = typeof productFilesTable.$inferSelect;

export const insertProductSaleSchema = createInsertSchema(productSalesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertProductSale = z.infer<typeof insertProductSaleSchema>;
export type ProductSale = typeof productSalesTable.$inferSelect;

export const insertProductAnalyticsSchema = createInsertSchema(
  productAnalyticsTable
).omit({
  id: true,
  createdAt: true,
});
export type InsertProductAnalytics = z.infer<typeof insertProductAnalyticsSchema>;
export type ProductAnalytics = typeof productAnalyticsTable.$inferSelect;
