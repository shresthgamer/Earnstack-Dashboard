import {
  pgTable,
  text,
  integer,
  timestamp,
  uuid,
  boolean,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

/* ─────────────────────────────────────────── */
/*  Websites                                   */
/* ─────────────────────────────────────────── */

export const websitesTable = pgTable(
  "websites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    domain: text("domain"),
    customDomain: text("custom_domain"),
    subdomain: text("subdomain"),
    logoUrl: text("logo_url"),
    faviconUrl: text("favicon_url"),
    status: text("status", { enum: ["draft", "published", "archived"] })
      .notNull()
      .default("draft"),
    primaryColor: text("primary_color").default("#7c3aed"),
    accentColor: text("accent_color").default("#10b981"),
    fontHeading: text("font_heading").default("Inter"),
    fontBody: text("font_body").default("Inter"),
    industry: text("industry"),
    description: text("description"),
    settings: jsonb("settings").$type<Record<string, unknown>>().default({}),
    totalPages: integer("total_pages").notNull().default(0),
    totalVisitors: integer("total_visitors").notNull().default(0),
    ownerId: text("owner_id").notNull().default("creator"),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => [
    index("websites_slug_idx").on(t.slug),
    index("websites_status_idx").on(t.status),
  ]
);

/* ─────────────────────────────────────────── */
/*  Website Pages                              */
/* ─────────────────────────────────────────── */

export type PageBlock = {
  id: string;
  type: string;
  props: Record<string, unknown>;
  children?: PageBlock[];
};

export type SeoMeta = {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noIndex?: boolean;
};

export const websitePagesTable = pgTable(
  "website_pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    websiteId: uuid("website_id")
      .notNull()
      .references(() => websitesTable.id),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    type: text("type", {
      enum: [
        "home",
        "about",
        "contact",
        "pricing",
        "blog",
        "landing",
        "thank-you",
        "legal",
        "custom",
        "faq",
        "team",
        "portfolio",
      ],
    })
      .notNull()
      .default("custom"),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    content: jsonb("content").$type<PageBlock[]>().notNull().default([]),
    seoMeta: jsonb("seo_meta").$type<SeoMeta>().default({}),
    isHomePage: boolean("is_home_page").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => [
    index("website_pages_website_id_idx").on(t.websiteId),
    index("website_pages_slug_idx").on(t.slug, t.websiteId),
  ]
);

/* ─────────────────────────────────────────── */
/*  Funnels                                    */
/* ─────────────────────────────────────────── */

export type FunnelStep = {
  id: string;
  type: string;
  title: string;
  pageId?: string;
  position: { x: number; y: number };
  settings?: Record<string, unknown>;
};

export type FunnelEdge = {
  id: string;
  source: string;
  target: string;
  label?: string;
};

export const websiteFunnelsTable = pgTable(
  "website_funnels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    websiteId: uuid("website_id")
      .notNull()
      .references(() => websitesTable.id),
    name: text("name").notNull(),
    description: text("description"),
    status: text("status", { enum: ["draft", "active", "paused"] })
      .notNull()
      .default("draft"),
    steps: jsonb("steps").$type<FunnelStep[]>().notNull().default([]),
    edges: jsonb("edges").$type<FunnelEdge[]>().notNull().default([]),
    totalConversions: integer("total_conversions").notNull().default(0),
    totalVisitors: integer("total_visitors").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("website_funnels_website_id_idx").on(t.websiteId)]
);

/* ─────────────────────────────────────────── */
/*  Media Library                              */
/* ─────────────────────────────────────────── */

export const websiteMediaTable = pgTable(
  "website_media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    websiteId: uuid("website_id").references(() => websitesTable.id),
    filename: text("filename").notNull(),
    url: text("url").notNull(),
    fileType: text("file_type", {
      enum: ["image", "video", "audio", "pdf", "svg", "other"],
    })
      .notNull()
      .default("image"),
    mimeType: text("mime_type"),
    fileSize: integer("file_size"),
    width: integer("width"),
    height: integer("height"),
    altText: text("alt_text"),
    folder: text("folder").default("root"),
    tags: text("tags").array().notNull().default([]),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("website_media_website_id_idx").on(t.websiteId),
    index("website_media_file_type_idx").on(t.fileType),
  ]
);

/* ─────────────────────────────────────────── */
/*  Templates                                  */
/* ─────────────────────────────────────────── */

export const websiteTemplatesTable = pgTable("website_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  industry: text("industry"),
  thumbnail: text("thumbnail"),
  description: text("description"),
  content: jsonb("content").$type<PageBlock[]>().notNull().default([]),
  isPremium: boolean("is_premium").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
