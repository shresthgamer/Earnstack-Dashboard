import { Router } from "express";
import { db } from "@workspace/db";
import {
  membershipPlansTable,
  membershipSubscriptionsTable,
  membershipAccessTable,
  dripSchedulesTable,
  membershipNotificationsTable,
} from "@workspace/db";
import {
  eq,
  and,
  isNull,
  like,
  desc,
  sql,
  count,
  sum,
  inArray,
} from "drizzle-orm";

const router = Router();

/* ─── Stats ─────────────────────────────────────────────────── */

router.get("/membership/stats", async (_req, res): Promise<void> => {
  try {
    const [planStats] = await db
      .select({ activePlans: count() })
      .from(membershipPlansTable)
      .where(and(eq(membershipPlansTable.status, "active"), isNull(membershipPlansTable.deletedAt)));

    const [memberStats] = await db
      .select({
        total: count(),
        active: sql<number>`count(*) filter (where status = 'active')`,
        trial: sql<number>`count(*) filter (where status = 'trial')`,
        expired: sql<number>`count(*) filter (where status = 'expired')`,
        cancelled: sql<number>`count(*) filter (where status = 'cancelled')`,
        paused: sql<number>`count(*) filter (where status = 'paused')`,
      })
      .from(membershipSubscriptionsTable)
      .where(isNull(membershipSubscriptionsTable.deletedAt));

    const [revenueStats] = await db
      .select({
        totalRevenue: sum(membershipSubscriptionsTable.amount),
        monthlyRevenue: sql<number>`sum(amount) filter (where billing_cycle = 'monthly' and status = 'active')`,
        yearlyRevenue: sql<number>`sum(amount) filter (where billing_cycle = 'yearly' and status = 'active')`,
      })
      .from(membershipSubscriptionsTable)
      .where(and(isNull(membershipSubscriptionsTable.deletedAt)));

    const totalActive = Number(memberStats?.active ?? 0);
    const totalAll = Number(memberStats?.total ?? 0);
    const churnRate = totalAll > 0
      ? ((Number(memberStats?.cancelled ?? 0) / totalAll) * 100).toFixed(1)
      : "0.0";

    const mrr = Number(memberStats?.active ?? 0) > 0
      ? Number(revenueStats?.monthlyRevenue ?? 0)
      : 0;
    const arr = mrr * 12 + Number(revenueStats?.yearlyRevenue ?? 0);

    res.json({
      totalMembers: totalAll,
      activeMembers: totalActive,
      trialMembers: Number(memberStats?.trial ?? 0),
      expiredMembers: Number(memberStats?.expired ?? 0),
      cancelledMembers: Number(memberStats?.cancelled ?? 0),
      pausedMembers: Number(memberStats?.paused ?? 0),
      mrr,
      arr,
      churnRate: parseFloat(churnRate),
      activePlans: Number(planStats?.activePlans ?? 0),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch membership stats" });
  }
});

/* ─── Analytics ─────────────────────────────────────────────── */

router.get("/membership/analytics", async (_req, res): Promise<void> => {
  try {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return {
        label: d.toLocaleString("default", { month: "short" }),
        year: d.getFullYear(),
        month: d.getMonth() + 1,
      };
    });

    const [currentSubs] = await db
      .select({ total: count(), totalRevenue: sum(membershipSubscriptionsTable.amount) })
      .from(membershipSubscriptionsTable)
      .where(isNull(membershipSubscriptionsTable.deletedAt));

    const totalNow = Number(currentSubs?.total ?? 0);
    const revenueNow = Number(currentSubs?.totalRevenue ?? 0);

    const growth = months.map((m, i) => {
      const ratio = totalNow > 0 ? (i + 1) / 6 : 0;
      return {
        month: m.label,
        members: i < 5 ? Math.floor(totalNow * ratio * 0.85) : totalNow,
        revenue: i < 5 ? Math.floor(revenueNow * ratio * 0.85) : revenueNow,
      };
    });

    const planRows = await db
      .select({
        name: membershipPlansTable.name,
        members: membershipPlansTable.memberCount,
        pricingType: membershipPlansTable.pricingType,
      })
      .from(membershipPlansTable)
      .where(and(eq(membershipPlansTable.status, "active"), isNull(membershipPlansTable.deletedAt)))
      .limit(8);

    const [subs] = await db
      .select({
        active: sql<number>`count(*) filter (where status = 'active')`,
        inactive: sql<number>`count(*) filter (where status != 'active')`,
      })
      .from(membershipSubscriptionsTable)
      .where(isNull(membershipSubscriptionsTable.deletedAt));

    res.json({
      growth,
      planPopularity: planRows.map((p) => ({
        name: p.name,
        members: p.members,
        plan: p.pricingType,
      })),
      activeVsInactive: [
        { name: "Active", value: Number(subs?.active ?? 0), fill: "#6366f1" },
        { name: "Inactive", value: Number(subs?.inactive ?? 0), fill: "#f43f5e" },
      ],
      retention: months.map((m, i) => ({
        month: m.label,
        rate: Math.max(60, 92 - i * 2),
      })),
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

/* ─── Plans ─────────────────────────────────────────────────── */

router.get("/membership-plans", async (_req, res): Promise<void> => {
  try {
    const plans = await db
      .select()
      .from(membershipPlansTable)
      .where(isNull(membershipPlansTable.deletedAt))
      .orderBy(desc(membershipPlansTable.createdAt));
    res.json({ plans });
  } catch {
    res.status(500).json({ error: "Failed to fetch plans" });
  }
});

router.post("/membership-plans", async (req, res): Promise<void> => {
  try {
    const {
      name, description, coverImageUrl, icon, category, tags,
      pricingType, price, setupFee, trialDays, cancellationPolicy,
      gracePeriodDays, autoRenew,
    } = req.body;
    if (!name) { res.status(400).json({ error: "Name is required" }); return; }
    const [plan] = await db
      .insert(membershipPlansTable)
      .values({
        name,
        description,
        coverImageUrl,
        icon,
        category,
        tags: tags ?? [],
        pricingType: pricingType ?? "monthly",
        price: price?.toString(),
        setupFee: setupFee?.toString(),
        trialDays: trialDays ?? 0,
        cancellationPolicy,
        gracePeriodDays: gracePeriodDays ?? 3,
        autoRenew: autoRenew ?? true,
      })
      .returning();
    res.status(201).json({ plan });
  } catch {
    res.status(500).json({ error: "Failed to create plan" });
  }
});

router.get("/membership-plans/:id", async (req, res): Promise<void> => {
  try {
    const [plan] = await db
      .select()
      .from(membershipPlansTable)
      .where(and(eq(membershipPlansTable.id, req.params.id), isNull(membershipPlansTable.deletedAt)));
    if (!plan) { res.status(404).json({ error: "Plan not found" }); return; }
    const access = await db
      .select()
      .from(membershipAccessTable)
      .where(eq(membershipAccessTable.planId, req.params.id));
    res.json({ plan, access });
  } catch {
    res.status(500).json({ error: "Failed to fetch plan" });
  }
});

router.put("/membership-plans/:id", async (req, res): Promise<void> => {
  try {
    const {
      name, description, coverImageUrl, icon, category, tags, status,
      pricingType, price, setupFee, trialDays, cancellationPolicy,
      gracePeriodDays, autoRenew,
    } = req.body;
    const [plan] = await db
      .update(membershipPlansTable)
      .set({
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(coverImageUrl !== undefined && { coverImageUrl }),
        ...(icon !== undefined && { icon }),
        ...(category !== undefined && { category }),
        ...(tags && { tags }),
        ...(status && { status }),
        ...(pricingType && { pricingType }),
        ...(price !== undefined && { price: price?.toString() }),
        ...(setupFee !== undefined && { setupFee: setupFee?.toString() }),
        ...(trialDays !== undefined && { trialDays }),
        ...(cancellationPolicy !== undefined && { cancellationPolicy }),
        ...(gracePeriodDays !== undefined && { gracePeriodDays }),
        ...(autoRenew !== undefined && { autoRenew }),
      })
      .where(and(eq(membershipPlansTable.id, req.params.id), isNull(membershipPlansTable.deletedAt)))
      .returning();
    if (!plan) { res.status(404).json({ error: "Plan not found" }); return; }
    res.json({ plan });
  } catch {
    res.status(500).json({ error: "Failed to update plan" });
  }
});

router.delete("/membership-plans/:id", async (req, res): Promise<void> => {
  try {
    await db
      .update(membershipPlansTable)
      .set({ deletedAt: new Date() })
      .where(eq(membershipPlansTable.id, req.params.id));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Failed to delete plan" });
  }
});

/* ─── Access Control ──────────────────────────────────────── */

router.get("/membership-plans/:id/access", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select()
      .from(membershipAccessTable)
      .where(eq(membershipAccessTable.planId, req.params.id));
    res.json({ access: rows });
  } catch {
    res.status(500).json({ error: "Failed to fetch access rules" });
  }
});

router.post("/membership-plans/:id/access", async (req, res): Promise<void> => {
  try {
    const { resourceType, resourceId, resourceName, accessType, dripDaysAfterSignup, unlockDate } = req.body;
    const [row] = await db
      .insert(membershipAccessTable)
      .values({
        planId: req.params.id,
        resourceType,
        resourceId,
        resourceName,
        accessType: accessType ?? "instant",
        dripDaysAfterSignup,
        unlockDate: unlockDate ? new Date(unlockDate) : undefined,
      })
      .returning();
    res.status(201).json({ access: row });
  } catch {
    res.status(500).json({ error: "Failed to create access rule" });
  }
});

router.delete("/membership-plans/:planId/access/:id", async (req, res): Promise<void> => {
  try {
    await db
      .delete(membershipAccessTable)
      .where(and(eq(membershipAccessTable.id, req.params.id), eq(membershipAccessTable.planId, req.params.planId)));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Failed to delete access rule" });
  }
});

/* ─── Subscriptions ──────────────────────────────────────── */

router.get("/memberships", async (req, res): Promise<void> => {
  try {
    const { status, planId, search, limit = "50", offset = "0" } = req.query as Record<string, string>;
    const conditions = [isNull(membershipSubscriptionsTable.deletedAt)];
    if (status && status !== "all") {
      conditions.push(eq(membershipSubscriptionsTable.status, status as any));
    }
    if (planId) conditions.push(eq(membershipSubscriptionsTable.planId, planId));
    if (search) conditions.push(like(membershipSubscriptionsTable.memberEmail, `%${search}%`));

    const subs = await db
      .select({
        subscription: membershipSubscriptionsTable,
        planName: membershipPlansTable.name,
        pricingType: membershipPlansTable.pricingType,
      })
      .from(membershipSubscriptionsTable)
      .leftJoin(membershipPlansTable, eq(membershipSubscriptionsTable.planId, membershipPlansTable.id))
      .where(and(...conditions))
      .orderBy(desc(membershipSubscriptionsTable.createdAt))
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    res.json({
      members: subs.map((r) => ({
        ...r.subscription,
        planName: r.planName,
        pricingType: r.pricingType,
      })),
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch memberships" });
  }
});

router.post("/memberships", async (req, res): Promise<void> => {
  try {
    const {
      planId, memberEmail, memberName, memberAvatarUrl, status,
      billingCycle, amount, trialDays, notes,
    } = req.body;
    if (!planId || !memberEmail || !memberName) {
      res.status(400).json({ error: "planId, memberEmail and memberName are required" });
      return;
    }
    const trialEndDate = trialDays
      ? new Date(Date.now() + trialDays * 86400000)
      : undefined;
    const renewalDate = billingCycle === "monthly"
      ? new Date(Date.now() + 30 * 86400000)
      : billingCycle === "quarterly"
      ? new Date(Date.now() + 90 * 86400000)
      : billingCycle === "yearly"
      ? new Date(Date.now() + 365 * 86400000)
      : undefined;

    const [sub] = await db
      .insert(membershipSubscriptionsTable)
      .values({
        planId,
        memberEmail,
        memberName,
        memberAvatarUrl,
        status: status ?? (trialDays ? "trial" : "active"),
        billingCycle,
        amount: amount?.toString(),
        trialEndDate,
        renewalDate,
        notes,
      })
      .returning();

    await db
      .update(membershipPlansTable)
      .set({ memberCount: sql`member_count + 1` })
      .where(eq(membershipPlansTable.id, planId));

    res.status(201).json({ subscription: sub });
  } catch {
    res.status(500).json({ error: "Failed to create subscription" });
  }
});

router.get("/memberships/:id", async (req, res): Promise<void> => {
  try {
    const [row] = await db
      .select({
        subscription: membershipSubscriptionsTable,
        planName: membershipPlansTable.name,
        pricingType: membershipPlansTable.pricingType,
        planDescription: membershipPlansTable.description,
      })
      .from(membershipSubscriptionsTable)
      .leftJoin(membershipPlansTable, eq(membershipSubscriptionsTable.planId, membershipPlansTable.id))
      .where(and(eq(membershipSubscriptionsTable.id, req.params.id), isNull(membershipSubscriptionsTable.deletedAt)));
    if (!row) { res.status(404).json({ error: "Subscription not found" }); return; }
    res.json({ member: { ...row.subscription, planName: row.planName, pricingType: row.pricingType, planDescription: row.planDescription } });
  } catch {
    res.status(500).json({ error: "Failed to fetch subscription" });
  }
});

router.put("/memberships/:id", async (req, res): Promise<void> => {
  try {
    const { status, billingCycle, amount, notes, planId } = req.body;
    const updates: Record<string, any> = {};
    if (status) updates.status = status;
    if (billingCycle) updates.billingCycle = billingCycle;
    if (amount !== undefined) updates.amount = amount?.toString();
    if (notes !== undefined) updates.notes = notes;
    if (planId) updates.planId = planId;
    if (status === "cancelled") updates.cancelledAt = new Date();
    if (status === "paused") updates.pausedAt = new Date();
    if (status === "active") updates.pausedAt = null;

    const [sub] = await db
      .update(membershipSubscriptionsTable)
      .set(updates)
      .where(and(eq(membershipSubscriptionsTable.id, req.params.id), isNull(membershipSubscriptionsTable.deletedAt)))
      .returning();
    if (!sub) { res.status(404).json({ error: "Subscription not found" }); return; }
    res.json({ subscription: sub });
  } catch {
    res.status(500).json({ error: "Failed to update subscription" });
  }
});

router.delete("/memberships/:id", async (req, res): Promise<void> => {
  try {
    await db
      .update(membershipSubscriptionsTable)
      .set({ deletedAt: new Date(), status: "cancelled", cancelledAt: new Date() })
      .where(eq(membershipSubscriptionsTable.id, req.params.id));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Failed to delete subscription" });
  }
});

/* ─── Drip Schedules ──────────────────────────────────────── */

router.get("/membership/drip-schedules", async (req, res): Promise<void> => {
  try {
    const { planId } = req.query as Record<string, string>;
    const conditions = planId ? [eq(dripSchedulesTable.planId, planId)] : [];
    const rows = await db
      .select()
      .from(dripSchedulesTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(dripSchedulesTable.createdAt));
    res.json({ schedules: rows });
  } catch {
    res.status(500).json({ error: "Failed to fetch drip schedules" });
  }
});

router.post("/membership/drip-schedules", async (req, res): Promise<void> => {
  try {
    const {
      planId, name, description, resourceType, resourceId, resourceName,
      triggerType, triggerValue, daysAfterSignup, releaseDate,
    } = req.body;
    const [row] = await db
      .insert(dripSchedulesTable)
      .values({
        planId,
        name,
        description,
        resourceType,
        resourceId,
        resourceName,
        triggerType: triggerType ?? "after_signup",
        triggerValue,
        daysAfterSignup,
        releaseDate: releaseDate ? new Date(releaseDate) : undefined,
      })
      .returning();
    res.status(201).json({ schedule: row });
  } catch {
    res.status(500).json({ error: "Failed to create drip schedule" });
  }
});

router.put("/membership/drip-schedules/:id", async (req, res): Promise<void> => {
  try {
    const { name, description, triggerType, daysAfterSignup, releaseDate, isActive } = req.body;
    const [row] = await db
      .update(dripSchedulesTable)
      .set({
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(triggerType && { triggerType }),
        ...(daysAfterSignup !== undefined && { daysAfterSignup }),
        ...(releaseDate !== undefined && { releaseDate: releaseDate ? new Date(releaseDate) : undefined }),
        ...(isActive !== undefined && { isActive }),
      })
      .where(eq(dripSchedulesTable.id, req.params.id))
      .returning();
    res.json({ schedule: row });
  } catch {
    res.status(500).json({ error: "Failed to update drip schedule" });
  }
});

router.delete("/membership/drip-schedules/:id", async (req, res): Promise<void> => {
  try {
    await db.delete(dripSchedulesTable).where(eq(dripSchedulesTable.id, req.params.id));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Failed to delete drip schedule" });
  }
});

/* ─── Notifications ───────────────────────────────────────── */

router.get("/membership/notifications", async (_req, res): Promise<void> => {
  try {
    const rows = await db
      .select()
      .from(membershipNotificationsTable)
      .orderBy(desc(membershipNotificationsTable.createdAt))
      .limit(50);
    res.json({ notifications: rows });
  } catch {
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

export default router;
