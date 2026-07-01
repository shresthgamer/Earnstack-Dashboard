import { Router } from "express";
import { db } from "@workspace/db";
import {
  communitiesTable,
  communityMembersTable,
  communityPostsTable,
  communityCommentsTable,
  communityReactionsTable,
  communityEventsTable,
  communityNotificationsTable,
  communityReportsTable,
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
  gt,
  gte,
} from "drizzle-orm";

const router = Router();

/* ─────────────────────────────────────────── */
/*  Dashboard Stats (all communities)          */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/dashboard-stats",
  async (req, res): Promise<void> => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [totals] = await db
        .select({
          totalCommunities: count(),
          activeCommunities: sql<number>`count(*) filter (where ${communitiesTable.status} = 'active')`,
          totalMembers: sql<number>`coalesce(sum(${communitiesTable.totalMembers}), 0)`,
          totalPosts: sql<number>`coalesce(sum(${communitiesTable.totalPosts}), 0)`,
        })
        .from(communitiesTable)
        .where(isNull(communitiesTable.deletedAt));

      const [todayPosts] = await db
        .select({ postsToday: count() })
        .from(communityPostsTable)
        .where(
          and(
            isNull(communityPostsTable.deletedAt),
            gte(communityPostsTable.createdAt, today)
          )
        );

      const [todayMembers] = await db
        .select({ newMembersToday: count() })
        .from(communityMembersTable)
        .where(gte(communityMembersTable.joinedAt, today));

      const totalMembers = Number(totals?.totalMembers ?? 0);
      const totalPosts = Number(totals?.totalPosts ?? 0);
      const engagementRate =
        totalMembers > 0
          ? Math.min(100, (totalPosts / totalMembers) * 10)
          : 0;

      res.json({
        totalCommunities: Number(totals?.totalCommunities ?? 0),
        totalMembers,
        activeCommunities: Number(totals?.activeCommunities ?? 0),
        totalPosts,
        postsToday: Number(todayPosts?.postsToday ?? 0),
        newMembersToday: Number(todayMembers?.newMembersToday ?? 0),
        engagementRate: Math.round(engagementRate * 10) / 10,
      });
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Communities                           */
/* ─────────────────────────────────────────── */

router.get("/communities", async (req, res): Promise<void> => {
  try {
    const {
      status,
      search,
      page = 1,
      limit = 20,
    } = req.query as Record<string, string>;
    const offset = (Number(page) - 1) * Number(limit);

    const conditions = [isNull(communitiesTable.deletedAt)];
    if (status && status !== "all") {
      conditions.push(eq(communitiesTable.status, status as "active" | "archived"));
    }
    if (search) {
      conditions.push(like(communitiesTable.name, `%${search}%`));
    }

    const [data, [{ total }]] = await Promise.all([
      db
        .select()
        .from(communitiesTable)
        .where(and(...conditions))
        .orderBy(desc(communitiesTable.createdAt))
        .limit(Number(limit))
        .offset(offset),
      db
        .select({ total: count() })
        .from(communitiesTable)
        .where(and(...conditions)),
    ]);

    res.json({ data, total: Number(total) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list communities" });
  }
});

/* ─────────────────────────────────────────── */
/*  Create Community                           */
/* ─────────────────────────────────────────── */

router.post("/communities", async (req, res): Promise<void> => {
  try {
    const body = req.body;
    if (!body.name || !body.slug) {
      res.status(400).json({ error: "name and slug are required" });
      return;
    }

    const [community] = await db
      .insert(communitiesTable)
      .values({
        name: body.name,
        slug: body.slug,
        description: body.description ?? null,
        logoUrl: body.logoUrl ?? null,
        coverImageUrl: body.coverImageUrl ?? null,
        category: body.category ?? null,
        tags: body.tags ?? [],
        privacy: body.privacy ?? "public",
        status: body.status ?? "active",
        ownerId: body.ownerId ?? "creator",
      })
      .returning();

    if (community) {
      await db.insert(communityMembersTable).values({
        communityId: community.id,
        memberEmail: "creator@earnstack.io",
        memberName: "You",
        role: "owner",
        points: 0,
        level: 1,
      });
    }

    res.status(201).json(community);
  } catch (err: any) {
    req.log.error(err);
    if (err.code === "23505") {
      res.status(409).json({ error: "Slug already exists" });
    } else {
      res.status(500).json({ error: "Failed to create community" });
    }
  }
});

/* ─────────────────────────────────────────── */
/*  Get Community                              */
/* ─────────────────────────────────────────── */

router.get("/communities/:communityId", async (req, res): Promise<void> => {
  try {
    const { communityId } = req.params;
    const [community] = await db
      .select()
      .from(communitiesTable)
      .where(
        and(
          eq(communitiesTable.id, communityId),
          isNull(communitiesTable.deletedAt)
        )
      );

    if (!community) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(community);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get community" });
  }
});

/* ─────────────────────────────────────────── */
/*  Update Community                           */
/* ─────────────────────────────────────────── */

router.put("/communities/:communityId", async (req, res): Promise<void> => {
  try {
    const { communityId } = req.params;
    const body = req.body;

    const allowed = [
      "name",
      "slug",
      "description",
      "logoUrl",
      "coverImageUrl",
      "category",
      "tags",
      "privacy",
      "status",
    ] as const;
    const updates: Record<string, unknown> = {};
    for (const key of allowed) {
      if (key in body) updates[key] = body[key];
    }

    const [updated] = await db
      .update(communitiesTable)
      .set(updates)
      .where(
        and(
          eq(communitiesTable.id, communityId),
          isNull(communitiesTable.deletedAt)
        )
      )
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update community" });
  }
});

/* ─────────────────────────────────────────── */
/*  Delete Community                           */
/* ─────────────────────────────────────────── */

router.delete("/communities/:communityId", async (req, res): Promise<void> => {
  try {
    const { communityId } = req.params;
    await db
      .update(communitiesTable)
      .set({ deletedAt: new Date() })
      .where(eq(communitiesTable.id, communityId));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete community" });
  }
});

/* ─────────────────────────────────────────── */
/*  Community Analytics                        */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/analytics",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const { period = "30d" } = req.query as { period?: string };

      const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;
      const since = new Date();
      since.setDate(since.getDate() - days);

      const [memberTotal] = await db
        .select({ total: count() })
        .from(communityMembersTable)
        .where(eq(communityMembersTable.communityId, communityId));

      const [prevMemberTotal] = await db
        .select({ total: count() })
        .from(communityMembersTable)
        .where(
          and(
            eq(communityMembersTable.communityId, communityId),
            sql`${communityMembersTable.joinedAt} < ${since}`
          )
        );

      const currentMembers = Number(memberTotal?.total ?? 0);
      const prevMembers = Number(prevMemberTotal?.total ?? 0);
      const memberGrowth =
        prevMembers > 0
          ? ((currentMembers - prevMembers) / prevMembers) * 100
          : 0;

      const topPosts = await db
        .select()
        .from(communityPostsTable)
        .where(
          and(
            eq(communityPostsTable.communityId, communityId),
            isNull(communityPostsTable.deletedAt)
          )
        )
        .orderBy(desc(communityPostsTable.likeCount))
        .limit(5);

      const topMembers = await db
        .select()
        .from(communityMembersTable)
        .where(
          and(
            eq(communityMembersTable.communityId, communityId),
            eq(communityMembersTable.isBanned, false)
          )
        )
        .orderBy(desc(communityMembersTable.points))
        .limit(5);

      const chartData = [];
      for (let i = Math.min(days, 14) - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split("T")[0];

        const dayStart = new Date(dateStr);
        const dayEnd = new Date(dateStr);
        dayEnd.setDate(dayEnd.getDate() + 1);

        const [postsCount] = await db
          .select({ c: count() })
          .from(communityPostsTable)
          .where(
            and(
              eq(communityPostsTable.communityId, communityId),
              gte(communityPostsTable.createdAt, dayStart),
              sql`${communityPostsTable.createdAt} < ${dayEnd}`
            )
          );

        const [commentsCount] = await db
          .select({ c: count() })
          .from(communityCommentsTable)
          .where(
            and(
              eq(communityCommentsTable.communityId, communityId),
              gte(communityCommentsTable.createdAt, dayStart),
              sql`${communityCommentsTable.createdAt} < ${dayEnd}`
            )
          );

        const [membersCount] = await db
          .select({ c: count() })
          .from(communityMembersTable)
          .where(
            and(
              eq(communityMembersTable.communityId, communityId),
              gte(communityMembersTable.joinedAt, dayStart),
              sql`${communityMembersTable.joinedAt} < ${dayEnd}`
            )
          );

        chartData.push({
          date: dateStr!,
          posts: Number(postsCount?.c ?? 0),
          comments: Number(commentsCount?.c ?? 0),
          members: Number(membersCount?.c ?? 0),
        });
      }

      const totalEngagements = chartData.reduce(
        (s, d) => s + d.posts + d.comments,
        0
      );
      const engagementRate =
        currentMembers > 0
          ? Math.min(100, (totalEngagements / currentMembers) * 5)
          : 0;

      res.json({
        memberGrowth: Math.round(memberGrowth * 10) / 10,
        dailyActiveUsers: Math.floor(currentMembers * 0.3),
        engagementRate: Math.round(engagementRate * 10) / 10,
        topPosts,
        topMembers,
        healthScore: Math.min(100, Math.round(engagementRate + memberGrowth)),
        chartData,
      });
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Posts                                 */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/posts",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const {
        postType,
        pinned,
        page = "1",
        limit = "20",
      } = req.query as Record<string, string>;
      const offset = (Number(page) - 1) * Number(limit);

      const conditions = [
        eq(communityPostsTable.communityId, communityId),
        isNull(communityPostsTable.deletedAt),
        eq(communityPostsTable.isDraft, false),
      ];
      if (postType) {
        conditions.push(eq(communityPostsTable.postType, postType as any));
      }
      if (pinned === "true") {
        conditions.push(eq(communityPostsTable.isPinned, true));
      }

      const [data, [{ total }]] = await Promise.all([
        db
          .select()
          .from(communityPostsTable)
          .where(and(...conditions))
          .orderBy(
            desc(communityPostsTable.isPinned),
            desc(communityPostsTable.createdAt)
          )
          .limit(Number(limit))
          .offset(offset),
        db
          .select({ total: count() })
          .from(communityPostsTable)
          .where(and(...conditions)),
      ]);

      res.json({ data, total: Number(total) });
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to list posts" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Create Post                                */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/posts",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const body = req.body;

      if (!body.content || !body.authorEmail) {
        res.status(400).json({ error: "content and authorEmail are required" });
        return;
      }

      const [post] = await db
        .insert(communityPostsTable)
        .values({
          communityId,
          authorEmail: body.authorEmail,
          authorName: body.authorName ?? null,
          postType: body.postType ?? "text",
          content: body.content,
          mediaUrls: body.mediaUrls ?? [],
          pollOptions: body.pollOptions ?? [],
          isPinned: body.isPinned ?? false,
          isDraft: body.isDraft ?? false,
          scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
        })
        .returning();

      await db
        .update(communitiesTable)
        .set({ totalPosts: sql`${communitiesTable.totalPosts} + 1` })
        .where(eq(communitiesTable.id, communityId));

      res.status(201).json(post);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to create post" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Update Post                                */
/* ─────────────────────────────────────────── */

router.put(
  "/communities/:communityId/posts/:postId",
  async (req, res): Promise<void> => {
    try {
      const { communityId, postId } = req.params;
      const body = req.body;

      const allowed = [
        "content",
        "postType",
        "mediaUrls",
        "pollOptions",
        "isDraft",
        "scheduledAt",
      ] as const;
      const updates: Record<string, unknown> = {};
      for (const key of allowed) {
        if (key in body) updates[key] = body[key];
      }

      const [updated] = await db
        .update(communityPostsTable)
        .set(updates)
        .where(
          and(
            eq(communityPostsTable.id, postId),
            eq(communityPostsTable.communityId, communityId),
            isNull(communityPostsTable.deletedAt)
          )
        )
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(updated);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to update post" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Delete Post                                */
/* ─────────────────────────────────────────── */

router.delete(
  "/communities/:communityId/posts/:postId",
  async (req, res): Promise<void> => {
    try {
      const { communityId, postId } = req.params;
      await db
        .update(communityPostsTable)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(communityPostsTable.id, postId),
            eq(communityPostsTable.communityId, communityId)
          )
        );

      await db
        .update(communitiesTable)
        .set({
          totalPosts: sql`greatest(${communitiesTable.totalPosts} - 1, 0)`,
        })
        .where(eq(communitiesTable.id, communityId));

      res.status(204).send();
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to delete post" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Pin Post                                   */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/posts/:postId/pin",
  async (req, res): Promise<void> => {
    try {
      const { communityId, postId } = req.params;
      const { pinned } = req.body;

      const [updated] = await db
        .update(communityPostsTable)
        .set({ isPinned: !!pinned })
        .where(
          and(
            eq(communityPostsTable.id, postId),
            eq(communityPostsTable.communityId, communityId)
          )
        )
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(updated);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to pin post" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Add / Toggle Reaction                      */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/posts/:postId/reactions",
  async (req, res): Promise<void> => {
    try {
      const { communityId, postId } = req.params;
      const { reactionType = "like", authorEmail } = req.body;

      if (!authorEmail) {
        res.status(400).json({ error: "authorEmail required" });
        return;
      }

      const [existing] = await db
        .select()
        .from(communityReactionsTable)
        .where(
          and(
            eq(communityReactionsTable.targetType, "post"),
            eq(communityReactionsTable.targetId, postId),
            eq(communityReactionsTable.authorEmail, authorEmail),
            eq(communityReactionsTable.reactionType, reactionType)
          )
        );

      if (existing) {
        await db
          .delete(communityReactionsTable)
          .where(eq(communityReactionsTable.id, existing.id));
        await db
          .update(communityPostsTable)
          .set({
            likeCount: sql`greatest(${communityPostsTable.likeCount} - 1, 0)`,
          })
          .where(eq(communityPostsTable.id, postId));
        res.json({ added: false });
      } else {
        await db.insert(communityReactionsTable).values({
          targetType: "post",
          targetId: postId,
          authorEmail,
          reactionType,
        });
        await db
          .update(communityPostsTable)
          .set({ likeCount: sql`${communityPostsTable.likeCount} + 1` })
          .where(eq(communityPostsTable.id, postId));
        res.json({ added: true });
      }
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to toggle reaction" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Comments                              */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/posts/:postId/comments",
  async (req, res): Promise<void> => {
    try {
      const { postId } = req.params;
      const comments = await db
        .select()
        .from(communityCommentsTable)
        .where(
          and(
            eq(communityCommentsTable.postId, postId),
            isNull(communityCommentsTable.deletedAt)
          )
        )
        .orderBy(asc(communityCommentsTable.createdAt));
      res.json(comments);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to list comments" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Create Comment                             */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/posts/:postId/comments",
  async (req, res): Promise<void> => {
    try {
      const { communityId, postId } = req.params;
      const body = req.body;

      if (!body.content || !body.authorEmail) {
        res.status(400).json({ error: "content and authorEmail are required" });
        return;
      }

      const [comment] = await db
        .insert(communityCommentsTable)
        .values({
          postId,
          communityId,
          authorEmail: body.authorEmail,
          authorName: body.authorName ?? null,
          content: body.content,
          parentId: body.parentId ?? null,
        })
        .returning();

      await db
        .update(communityPostsTable)
        .set({
          commentCount: sql`${communityPostsTable.commentCount} + 1`,
        })
        .where(eq(communityPostsTable.id, postId));

      res.status(201).json(comment);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to create comment" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Update Comment                             */
/* ─────────────────────────────────────────── */

router.put(
  "/communities/:communityId/posts/:postId/comments/:commentId",
  async (req, res): Promise<void> => {
    try {
      const { commentId } = req.params;
      const { content } = req.body;

      const [updated] = await db
        .update(communityCommentsTable)
        .set({ content })
        .where(
          and(
            eq(communityCommentsTable.id, commentId),
            isNull(communityCommentsTable.deletedAt)
          )
        )
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(updated);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to update comment" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Delete Comment                             */
/* ─────────────────────────────────────────── */

router.delete(
  "/communities/:communityId/posts/:postId/comments/:commentId",
  async (req, res): Promise<void> => {
    try {
      const { commentId, postId } = req.params;
      await db
        .update(communityCommentsTable)
        .set({ deletedAt: new Date() })
        .where(eq(communityCommentsTable.id, commentId));

      await db
        .update(communityPostsTable)
        .set({
          commentCount: sql`greatest(${communityPostsTable.commentCount} - 1, 0)`,
        })
        .where(eq(communityPostsTable.id, postId));

      res.status(204).send();
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to delete comment" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Members                               */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/members",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const {
        role,
        search,
        page = "1",
        limit = "20",
      } = req.query as Record<string, string>;
      const offset = (Number(page) - 1) * Number(limit);

      const conditions = [
        eq(communityMembersTable.communityId, communityId),
        eq(communityMembersTable.isBanned, false),
      ];
      if (role) {
        conditions.push(eq(communityMembersTable.role, role as any));
      }
      if (search) {
        conditions.push(
          sql`(${communityMembersTable.memberEmail} ilike ${"%" + search + "%"} or ${communityMembersTable.memberName} ilike ${"%" + search + "%"})`
        );
      }

      const [data, [{ total }]] = await Promise.all([
        db
          .select()
          .from(communityMembersTable)
          .where(and(...conditions))
          .orderBy(
            desc(communityMembersTable.role),
            desc(communityMembersTable.points)
          )
          .limit(Number(limit))
          .offset(offset),
        db
          .select({ total: count() })
          .from(communityMembersTable)
          .where(and(...conditions)),
      ]);

      res.json({ data, total: Number(total) });
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to list members" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Invite Member                              */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/members/invite",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const { memberEmail, memberName, role = "member" } = req.body;

      if (!memberEmail) {
        res.status(400).json({ error: "memberEmail required" });
        return;
      }

      const [member] = await db
        .insert(communityMembersTable)
        .values({
          communityId,
          memberEmail,
          memberName: memberName ?? null,
          role,
        })
        .onConflictDoNothing()
        .returning();

      await db
        .update(communitiesTable)
        .set({ totalMembers: sql`${communitiesTable.totalMembers} + 1` })
        .where(eq(communitiesTable.id, communityId));

      res.status(201).json(member);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to invite member" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Update Member (role / ban)                 */
/* ─────────────────────────────────────────── */

router.put(
  "/communities/:communityId/members/:memberId",
  async (req, res): Promise<void> => {
    try {
      const { memberId } = req.params;
      const { role, isBanned } = req.body;

      const updates: Record<string, unknown> = {};
      if (role !== undefined) updates.role = role;
      if (isBanned !== undefined) updates.isBanned = isBanned;

      const [updated] = await db
        .update(communityMembersTable)
        .set(updates)
        .where(eq(communityMembersTable.id, memberId))
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(updated);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to update member" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Remove Member                              */
/* ─────────────────────────────────────────── */

router.delete(
  "/communities/:communityId/members/:memberId",
  async (req, res): Promise<void> => {
    try {
      const { memberId, communityId } = req.params;
      await db
        .delete(communityMembersTable)
        .where(eq(communityMembersTable.id, memberId));

      await db
        .update(communitiesTable)
        .set({
          totalMembers: sql`greatest(${communitiesTable.totalMembers} - 1, 0)`,
        })
        .where(eq(communitiesTable.id, communityId));

      res.status(204).send();
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to remove member" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Events                                */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/events",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const { upcoming } = req.query as { upcoming?: string };

      const conditions = [
        eq(communityEventsTable.communityId, communityId),
        isNull(communityEventsTable.deletedAt),
      ];
      if (upcoming === "true") {
        conditions.push(gt(communityEventsTable.startTime, new Date()));
      }

      const events = await db
        .select()
        .from(communityEventsTable)
        .where(and(...conditions))
        .orderBy(asc(communityEventsTable.startTime));

      res.json(events);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to list events" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Create Event                               */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/events",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const body = req.body;

      if (!body.title || !body.startTime) {
        res.status(400).json({ error: "title and startTime are required" });
        return;
      }

      const [event] = await db
        .insert(communityEventsTable)
        .values({
          communityId,
          title: body.title,
          description: body.description ?? null,
          eventType: body.eventType ?? "online",
          location: body.location ?? null,
          meetingUrl: body.meetingUrl ?? null,
          coverImageUrl: body.coverImageUrl ?? null,
          startTime: new Date(body.startTime),
          endTime: body.endTime ? new Date(body.endTime) : null,
          maxAttendees: body.maxAttendees ?? null,
          isPublished: body.isPublished ?? false,
        })
        .returning();

      res.status(201).json(event);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to create event" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  RSVP to Event                              */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/events/:eventId/rsvp",
  async (req, res): Promise<void> => {
    try {
      const { eventId } = req.params;
      const [updated] = await db
        .update(communityEventsTable)
        .set({ rsvpCount: sql`${communityEventsTable.rsvpCount} + 1` })
        .where(eq(communityEventsTable.id, eventId))
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(updated);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to RSVP" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Notifications                         */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/notifications",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const { recipientEmail, unreadOnly } = req.query as Record<
        string,
        string
      >;

      const conditions = [
        eq(communityNotificationsTable.communityId, communityId),
      ];
      if (recipientEmail) {
        conditions.push(
          eq(communityNotificationsTable.recipientEmail, recipientEmail)
        );
      }
      if (unreadOnly === "true") {
        conditions.push(eq(communityNotificationsTable.isRead, false));
      }

      const notifications = await db
        .select()
        .from(communityNotificationsTable)
        .where(and(...conditions))
        .orderBy(desc(communityNotificationsTable.createdAt))
        .limit(50);

      res.json(notifications);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to list notifications" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Mark Notification Read                     */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/notifications/:notificationId/read",
  async (req, res): Promise<void> => {
    try {
      const { notificationId } = req.params;
      await db
        .update(communityNotificationsTable)
        .set({ isRead: true })
        .where(eq(communityNotificationsTable.id, notificationId));
      res.json({ ok: true });
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to mark read" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  List Reports                               */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/reports",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const { status } = req.query as { status?: string };

      const conditions = [
        eq(communityReportsTable.communityId, communityId),
      ];
      if (status) {
        conditions.push(
          eq(communityReportsTable.status, status as any)
        );
      }

      const reports = await db
        .select()
        .from(communityReportsTable)
        .where(and(...conditions))
        .orderBy(desc(communityReportsTable.createdAt));

      res.json(reports);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to list reports" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  File Report                                */
/* ─────────────────────────────────────────── */

router.post(
  "/communities/:communityId/reports",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const body = req.body;

      if (!body.reporterEmail || !body.targetType || !body.targetId || !body.reason) {
        res.status(400).json({ error: "reporterEmail, targetType, targetId, and reason are required" });
        return;
      }

      const [report] = await db
        .insert(communityReportsTable)
        .values({
          communityId,
          reporterEmail: body.reporterEmail,
          targetType: body.targetType,
          targetId: body.targetId,
          reason: body.reason,
          description: body.description ?? null,
        })
        .returning();

      res.status(201).json(report);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to file report" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Resolve / Dismiss Report                   */
/* ─────────────────────────────────────────── */

router.put(
  "/communities/:communityId/reports/:reportId",
  async (req, res): Promise<void> => {
    try {
      const { reportId } = req.params;
      const { status, resolvedBy } = req.body;

      const [updated] = await db
        .update(communityReportsTable)
        .set({
          status,
          resolvedBy: resolvedBy ?? null,
          resolvedAt: new Date(),
        })
        .where(eq(communityReportsTable.id, reportId))
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.json(updated);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to resolve report" });
    }
  }
);

/* ─────────────────────────────────────────── */
/*  Leaderboard                                */
/* ─────────────────────────────────────────── */

router.get(
  "/communities/:communityId/leaderboard",
  async (req, res): Promise<void> => {
    try {
      const { communityId } = req.params;
      const { limit = "10" } = req.query as Record<string, string>;

      const members = await db
        .select()
        .from(communityMembersTable)
        .where(
          and(
            eq(communityMembersTable.communityId, communityId),
            eq(communityMembersTable.isBanned, false)
          )
        )
        .orderBy(desc(communityMembersTable.points))
        .limit(Number(limit));

      const leaderboard = members.map((m, i) => ({
        memberId: m.id,
        memberEmail: m.memberEmail,
        memberName: m.memberName,
        memberAvatar: m.memberAvatar,
        points: m.points,
        level: m.level,
        rank: i + 1,
      }));

      res.json(leaderboard);
    } catch (err) {
      req.log.error(err);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  }
);

export default router;
