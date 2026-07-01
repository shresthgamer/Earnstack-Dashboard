import { Router } from "express";
import { db } from "@workspace/db";
import {
  websitesTable,
  websitePagesTable,
  websiteFunnelsTable,
  websiteMediaTable,
  websiteTemplatesTable,
} from "@workspace/db";
import {
  eq,
  and,
  isNull,
  like,
  desc,
  asc,
  sql,
  count,
} from "drizzle-orm";

const router = Router();

/* ─────────────────────────────────────────── */
/*  Website Stats                              */
/* ─────────────────────────────────────────── */

router.get("/websites/stats", async (req, res): Promise<void> => {
  try {
    const [totals] = await db
      .select({
        totalWebsites: count(),
        publishedWebsites: sql<number>`count(*) filter (where ${websitesTable.status} = 'published')`,
        totalPages: sql<number>`coalesce(sum(${websitesTable.totalPages}), 0)`,
        totalVisitors: sql<number>`coalesce(sum(${websitesTable.totalVisitors}), 0)`,
      })
      .from(websitesTable)
      .where(isNull(websitesTable.deletedAt));

    res.json({
      totalWebsites: Number(totals?.totalWebsites ?? 0),
      publishedWebsites: Number(totals?.publishedWebsites ?? 0),
      totalPages: Number(totals?.totalPages ?? 0),
      totalVisitors: Number(totals?.totalVisitors ?? 0),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

/* ─────────────────────────────────────────── */
/*  List Websites                              */
/* ─────────────────────────────────────────── */

router.get("/websites", async (req, res): Promise<void> => {
  try {
    const { status, search, page = "1", limit = "20" } = req.query as Record<string, string>;
    const offset = (Number(page) - 1) * Number(limit);

    const conditions = [isNull(websitesTable.deletedAt)];
    if (status && status !== "all") conditions.push(eq(websitesTable.status, status as any));
    if (search) conditions.push(like(websitesTable.name, `%${search}%`));

    const [data, [{ total }]] = await Promise.all([
      db.select().from(websitesTable).where(and(...conditions))
        .orderBy(desc(websitesTable.updatedAt)).limit(Number(limit)).offset(offset),
      db.select({ total: count() }).from(websitesTable).where(and(...conditions)),
    ]);

    res.json({ data, total: Number(total) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list websites" });
  }
});

/* ─────────────────────────────────────────── */
/*  Create Website                             */
/* ─────────────────────────────────────────── */

router.post("/websites", async (req, res): Promise<void> => {
  try {
    const body = req.body;
    if (!body.name || !body.slug) {
      res.status(400).json({ error: "name and slug are required" });
      return;
    }

    const [website] = await db.insert(websitesTable).values({
      name: body.name,
      slug: body.slug,
      description: body.description ?? null,
      industry: body.industry ?? null,
      primaryColor: body.primaryColor ?? "#7c3aed",
      accentColor: body.accentColor ?? "#10b981",
    }).returning();

    // Create a default home page
    if (website) {
      await db.insert(websitePagesTable).values({
        websiteId: website.id,
        title: "Home",
        slug: "home",
        type: "home",
        isHomePage: true,
        content: [
          {
            id: `block-${Date.now()}`,
            type: "hero",
            props: {
              title: `Welcome to ${body.name}`,
              subtitle: "Build something amazing today.",
              buttonText: "Get Started",
              buttonUrl: "#",
              backgroundColor: body.primaryColor ?? "#7c3aed",
              textColor: "#ffffff",
              height: "80vh",
              alignment: "center",
            },
          },
        ],
      });
      await db.update(websitesTable).set({ totalPages: 1 }).where(eq(websitesTable.id, website.id));
    }

    res.status(201).json(website);
  } catch (err: any) {
    req.log.error(err);
    if (err.code === "23505") res.status(409).json({ error: "Slug already exists" });
    else res.status(500).json({ error: "Failed to create website" });
  }
});

/* ─────────────────────────────────────────── */
/*  Get Website                                */
/* ─────────────────────────────────────────── */

router.get("/websites/:websiteId", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const [website] = await db.select().from(websitesTable)
      .where(and(eq(websitesTable.id, websiteId), isNull(websitesTable.deletedAt)));
    if (!website) { res.status(404).json({ error: "Not found" }); return; }
    res.json(website);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get website" });
  }
});

/* ─────────────────────────────────────────── */
/*  Update Website                             */
/* ─────────────────────────────────────────── */

router.put("/websites/:websiteId", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const allowed = ["name", "slug", "description", "domain", "customDomain", "subdomain",
      "logoUrl", "faviconUrl", "primaryColor", "accentColor", "fontHeading", "fontBody",
      "industry", "settings", "status"] as const;
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of allowed) if (key in req.body) updates[key] = req.body[key];

    const [updated] = await db.update(websitesTable).set(updates)
      .where(and(eq(websitesTable.id, websiteId), isNull(websitesTable.deletedAt))).returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update website" });
  }
});

/* ─────────────────────────────────────────── */
/*  Delete Website                             */
/* ─────────────────────────────────────────── */

router.delete("/websites/:websiteId", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    await db.update(websitesTable).set({ deletedAt: new Date() }).where(eq(websitesTable.id, websiteId));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete website" });
  }
});

/* ─────────────────────────────────────────── */
/*  Publish Website                            */
/* ─────────────────────────────────────────── */

router.post("/websites/:websiteId/publish", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const now = new Date();
    await db.update(websitesTable).set({ status: "published", publishedAt: now, updatedAt: now })
      .where(eq(websitesTable.id, websiteId));
    await db.update(websitePagesTable).set({ status: "published", publishedAt: now })
      .where(and(eq(websitePagesTable.websiteId, websiteId), isNull(websitePagesTable.deletedAt)));
    res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to publish" });
  }
});

/* ─────────────────────────────────────────── */
/*  List Pages                                 */
/* ─────────────────────────────────────────── */

router.get("/websites/:websiteId/pages", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const pages = await db.select().from(websitePagesTable)
      .where(and(eq(websitePagesTable.websiteId, websiteId), isNull(websitePagesTable.deletedAt)))
      .orderBy(asc(websitePagesTable.sortOrder), asc(websitePagesTable.createdAt));
    res.json(pages);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list pages" });
  }
});

/* ─────────────────────────────────────────── */
/*  Create Page                                */
/* ─────────────────────────────────────────── */

router.post("/websites/:websiteId/pages", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const body = req.body;
    if (!body.title || !body.slug) { res.status(400).json({ error: "title and slug required" }); return; }

    const [page] = await db.insert(websitePagesTable).values({
      websiteId,
      title: body.title,
      slug: body.slug,
      type: body.type ?? "custom",
      content: body.content ?? [],
      seoMeta: body.seoMeta ?? {},
    }).returning();

    await db.update(websitesTable).set({
      totalPages: sql`${websitesTable.totalPages} + 1`,
      updatedAt: new Date(),
    }).where(eq(websitesTable.id, websiteId));

    res.status(201).json(page);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create page" });
  }
});

/* ─────────────────────────────────────────── */
/*  Get Page                                   */
/* ─────────────────────────────────────────── */

router.get("/websites/:websiteId/pages/:pageId", async (req, res): Promise<void> => {
  try {
    const { websiteId, pageId } = req.params;
    const [page] = await db.select().from(websitePagesTable)
      .where(and(eq(websitePagesTable.id, pageId), eq(websitePagesTable.websiteId, websiteId), isNull(websitePagesTable.deletedAt)));
    if (!page) { res.status(404).json({ error: "Not found" }); return; }
    res.json(page);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get page" });
  }
});

/* ─────────────────────────────────────────── */
/*  Update Page                                */
/* ─────────────────────────────────────────── */

router.put("/websites/:websiteId/pages/:pageId", async (req, res): Promise<void> => {
  try {
    const { websiteId, pageId } = req.params;
    const allowed = ["title", "slug", "content", "seoMeta", "status", "sortOrder", "isHomePage"] as const;
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of allowed) if (key in req.body) updates[key] = req.body[key];

    const [updated] = await db.update(websitePagesTable).set(updates)
      .where(and(eq(websitePagesTable.id, pageId), eq(websitePagesTable.websiteId, websiteId), isNull(websitePagesTable.deletedAt)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    await db.update(websitesTable).set({ updatedAt: new Date() }).where(eq(websitesTable.id, websiteId));
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update page" });
  }
});

/* ─────────────────────────────────────────── */
/*  Delete Page                                */
/* ─────────────────────────────────────────── */

router.delete("/websites/:websiteId/pages/:pageId", async (req, res): Promise<void> => {
  try {
    const { websiteId, pageId } = req.params;
    await db.update(websitePagesTable).set({ deletedAt: new Date() })
      .where(and(eq(websitePagesTable.id, pageId), eq(websitePagesTable.websiteId, websiteId)));
    await db.update(websitesTable).set({
      totalPages: sql`greatest(${websitesTable.totalPages} - 1, 0)`,
      updatedAt: new Date(),
    }).where(eq(websitesTable.id, websiteId));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete page" });
  }
});

/* ─────────────────────────────────────────── */
/*  Duplicate Page                             */
/* ─────────────────────────────────────────── */

router.post("/websites/:websiteId/pages/:pageId/duplicate", async (req, res): Promise<void> => {
  try {
    const { websiteId, pageId } = req.params;
    const [source] = await db.select().from(websitePagesTable)
      .where(and(eq(websitePagesTable.id, pageId), eq(websitePagesTable.websiteId, websiteId)));
    if (!source) { res.status(404).json({ error: "Not found" }); return; }

    const [copy] = await db.insert(websitePagesTable).values({
      websiteId,
      title: `${source.title} (Copy)`,
      slug: `${source.slug}-copy-${Date.now()}`,
      type: source.type,
      content: source.content,
      seoMeta: source.seoMeta,
    }).returning();

    await db.update(websitesTable).set({
      totalPages: sql`${websitesTable.totalPages} + 1`,
      updatedAt: new Date(),
    }).where(eq(websitesTable.id, websiteId));

    res.status(201).json(copy);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to duplicate page" });
  }
});

/* ─────────────────────────────────────────── */
/*  List Funnels                               */
/* ─────────────────────────────────────────── */

router.get("/websites/:websiteId/funnels", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const funnels = await db.select().from(websiteFunnelsTable)
      .where(eq(websiteFunnelsTable.websiteId, websiteId))
      .orderBy(desc(websiteFunnelsTable.createdAt));
    res.json(funnels);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list funnels" });
  }
});

/* ─────────────────────────────────────────── */
/*  Create Funnel                              */
/* ─────────────────────────────────────────── */

router.post("/websites/:websiteId/funnels", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const body = req.body;
    if (!body.name) { res.status(400).json({ error: "name required" }); return; }

    const landingId = `step-${Date.now()}-1`;
    const salesId = `step-${Date.now()}-2`;
    const checkoutId = `step-${Date.now()}-3`;
    const thankyouId = `step-${Date.now()}-4`;

    const [funnel] = await db.insert(websiteFunnelsTable).values({
      websiteId,
      name: body.name,
      description: body.description ?? null,
      steps: body.steps ?? [
        { id: landingId, type: "landing", title: "Landing Page", position: { x: 100, y: 200 } },
        { id: salesId, type: "sales", title: "Sales Page", position: { x: 340, y: 200 } },
        { id: checkoutId, type: "checkout", title: "Checkout", position: { x: 580, y: 200 } },
        { id: thankyouId, type: "thank-you", title: "Thank You", position: { x: 820, y: 200 } },
      ],
      edges: body.edges ?? [
        { id: `e1`, source: landingId, target: salesId },
        { id: `e2`, source: salesId, target: checkoutId },
        { id: `e3`, source: checkoutId, target: thankyouId },
      ],
    }).returning();

    res.status(201).json(funnel);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create funnel" });
  }
});

/* ─────────────────────────────────────────── */
/*  Get Funnel                                 */
/* ─────────────────────────────────────────── */

router.get("/websites/:websiteId/funnels/:funnelId", async (req, res): Promise<void> => {
  try {
    const { websiteId, funnelId } = req.params;
    const [funnel] = await db.select().from(websiteFunnelsTable)
      .where(and(eq(websiteFunnelsTable.id, funnelId), eq(websiteFunnelsTable.websiteId, websiteId)));
    if (!funnel) { res.status(404).json({ error: "Not found" }); return; }
    res.json(funnel);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get funnel" });
  }
});

/* ─────────────────────────────────────────── */
/*  Update Funnel                              */
/* ─────────────────────────────────────────── */

router.put("/websites/:websiteId/funnels/:funnelId", async (req, res): Promise<void> => {
  try {
    const { websiteId, funnelId } = req.params;
    const allowed = ["name", "description", "status", "steps", "edges"] as const;
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of allowed) if (key in req.body) updates[key] = req.body[key];

    const [updated] = await db.update(websiteFunnelsTable).set(updates)
      .where(and(eq(websiteFunnelsTable.id, funnelId), eq(websiteFunnelsTable.websiteId, websiteId)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update funnel" });
  }
});

/* ─────────────────────────────────────────── */
/*  Delete Funnel                              */
/* ─────────────────────────────────────────── */

router.delete("/websites/:websiteId/funnels/:funnelId", async (req, res): Promise<void> => {
  try {
    const { websiteId, funnelId } = req.params;
    await db.delete(websiteFunnelsTable)
      .where(and(eq(websiteFunnelsTable.id, funnelId), eq(websiteFunnelsTable.websiteId, websiteId)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete funnel" });
  }
});

/* ─────────────────────────────────────────── */
/*  Media Library                              */
/* ─────────────────────────────────────────── */

router.get("/websites/:websiteId/media", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const media = await db.select().from(websiteMediaTable)
      .where(eq(websiteMediaTable.websiteId, websiteId))
      .orderBy(desc(websiteMediaTable.createdAt));
    res.json(media);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list media" });
  }
});

router.post("/websites/:websiteId/media", async (req, res): Promise<void> => {
  try {
    const { websiteId } = req.params;
    const body = req.body;
    const [media] = await db.insert(websiteMediaTable).values({
      websiteId,
      filename: body.filename,
      url: body.url,
      fileType: body.fileType ?? "image",
      mimeType: body.mimeType ?? null,
      fileSize: body.fileSize ?? null,
      altText: body.altText ?? null,
      tags: body.tags ?? [],
    }).returning();
    res.status(201).json(media);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to add media" });
  }
});

router.delete("/websites/:websiteId/media/:mediaId", async (req, res): Promise<void> => {
  try {
    const { websiteId, mediaId } = req.params;
    await db.delete(websiteMediaTable)
      .where(and(eq(websiteMediaTable.id, mediaId), eq(websiteMediaTable.websiteId, websiteId)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete media" });
  }
});

/* ─────────────────────────────────────────── */
/*  Templates                                  */
/* ─────────────────────────────────────────── */

router.get("/website-templates", async (req, res): Promise<void> => {
  try {
    const { category } = req.query as { category?: string };
    const conditions = [eq(websiteTemplatesTable.isActive, true)];
    if (category) conditions.push(eq(websiteTemplatesTable.category, category));

    const templates = await db.select().from(websiteTemplatesTable)
      .where(and(...conditions))
      .orderBy(asc(websiteTemplatesTable.sortOrder));
    res.json(templates);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list templates" });
  }
});

export default router;
