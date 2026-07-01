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

export const membershipPlansTable = pgTable(
  "membership_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    description: text("description"),
    coverImageUrl: text("cover_image_url"),
    icon: text("icon"),
    category: text("category"),
    tags: text("tags").array().notNull().default([]),
    status: text("status", { enum: ["active", "inactive", "archived"] })
      .notNull()
      .default("active"),
    pricingType: text("pricing_type", {
      enum: ["free", "monthly", "quarterly", "yearly", "lifetime"],
    })
      .notNull()
      .default("monthly"),
    price: numeric("price", { precision: 10, scale: 2 }),
    setupFee: numeric("setup_fee", { precision: 10, scale: 2 }),
    trialDays: integer("trial_days").notNull().default(0),
    cancellationPolicy: text("cancellation_policy"),
    gracePeriodDays: integer("grace_period_days").notNull().default(3),
    autoRenew: boolean("auto_renew").notNull().default(true),
    memberCount: integer("member_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [index("membership_plans_status_idx").on(t.status)],
);

export const membershipSubscriptionsTable = pgTable(
  "membership_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .references(() => membershipPlansTable.id)
      .notNull(),
    memberEmail: text("member_email").notNull(),
    memberName: text("member_name").notNull(),
    memberAvatarUrl: text("member_avatar_url"),
    status: text("status", {
      enum: ["active", "trial", "expired", "cancelled", "paused", "suspended"],
    })
      .notNull()
      .default("active"),
    startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
    trialEndDate: timestamp("trial_end_date", { withTimezone: true }),
    renewalDate: timestamp("renewal_date", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    pausedAt: timestamp("paused_at", { withTimezone: true }),
    billingCycle: text("billing_cycle", {
      enum: ["monthly", "quarterly", "yearly", "lifetime"],
    }),
    amount: numeric("amount", { precision: 10, scale: 2 }),
    currency: text("currency").notNull().default("USD"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("ms_plan_id_idx").on(t.planId),
    index("ms_status_idx").on(t.status),
    index("ms_member_email_idx").on(t.memberEmail),
  ],
);

export const membershipAccessTable = pgTable(
  "membership_access",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .references(() => membershipPlansTable.id)
      .notNull(),
    resourceType: text("resource_type", {
      enum: [
        "digital_product",
        "course",
        "community",
        "download",
        "video",
        "document",
        "page",
        "live_event",
        "coaching",
        "future_content",
      ],
    }).notNull(),
    resourceId: text("resource_id"),
    resourceName: text("resource_name"),
    accessType: text("access_type", {
      enum: ["instant", "drip", "scheduled", "sequential"],
    })
      .notNull()
      .default("instant"),
    dripDaysAfterSignup: integer("drip_days_after_signup"),
    unlockDate: timestamp("unlock_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [index("ma_plan_id_idx").on(t.planId)],
);

export const dripSchedulesTable = pgTable(
  "drip_schedules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .references(() => membershipPlansTable.id)
      .notNull(),
    name: text("name").notNull(),
    description: text("description"),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    resourceName: text("resource_name"),
    triggerType: text("trigger_type", {
      enum: [
        "after_signup",
        "specific_date",
        "weekly",
        "monthly",
        "manual",
        "lesson_completion",
      ],
    })
      .notNull()
      .default("after_signup"),
    triggerValue: text("trigger_value"),
    daysAfterSignup: integer("days_after_signup"),
    releaseDate: timestamp("release_date", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [index("ds_plan_id_idx").on(t.planId)],
);

export const membershipNotificationsTable = pgTable(
  "membership_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: text("type", {
      enum: [
        "welcome",
        "trial_ending",
        "payment_failed",
        "renewal_reminder",
        "expired",
        "new_content",
        "community_invite",
        "course_released",
      ],
    }).notNull(),
    subscriptionId: uuid("subscription_id").references(
      () => membershipSubscriptionsTable.id,
    ),
    memberEmail: text("member_email").notNull(),
    subject: text("subject"),
    message: text("message"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    status: text("status", { enum: ["pending", "sent", "failed"] })
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("mn_subscription_id_idx").on(t.subscriptionId)],
);
