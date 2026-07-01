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
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/* ─────────────────────────────────────────── */
/*  Communities                               */
/* ─────────────────────────────────────────── */

export const communitiesTable = pgTable(
  "communities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    logoUrl: text("logo_url"),
    coverImageUrl: text("cover_image_url"),
    category: text("category"),
    tags: text("tags").array().notNull().default([]),
    privacy: text("privacy", {
      enum: ["public", "private", "paid", "invite_only"],
    })
      .notNull()
      .default("public"),
    status: text("status", { enum: ["active", "archived"] })
      .notNull()
      .default("active"),
    ownerId: text("owner_id").notNull().default("creator"),
    totalMembers: integer("total_members").notNull().default(0),
    totalPosts: integer("total_posts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("communities_status_idx").on(t.status),
    index("communities_privacy_idx").on(t.privacy),
    index("communities_slug_idx").on(t.slug),
  ]
);

/* ─────────────────────────────────────────── */
/*  Community Members                          */
/* ─────────────────────────────────────────── */

export const communityMembersTable = pgTable(
  "community_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    memberEmail: text("member_email").notNull(),
    memberName: text("member_name"),
    memberAvatar: text("member_avatar"),
    role: text("role", {
      enum: ["owner", "admin", "moderator", "member"],
    })
      .notNull()
      .default("member"),
    points: integer("points").notNull().default(0),
    level: integer("level").notNull().default(1),
    isBanned: boolean("is_banned").notNull().default(false),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("community_members_community_id_idx").on(t.communityId),
    index("community_members_email_idx").on(t.memberEmail),
    index("community_members_role_idx").on(t.role),
  ]
);

/* ─────────────────────────────────────────── */
/*  Posts                                      */
/* ─────────────────────────────────────────── */

export const communityPostsTable = pgTable(
  "community_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    authorEmail: text("author_email").notNull(),
    authorName: text("author_name"),
    postType: text("post_type", {
      enum: ["text", "image", "video", "poll", "file", "announcement"],
    })
      .notNull()
      .default("text"),
    content: text("content").notNull(),
    mediaUrls: text("media_urls").array().notNull().default([]),
    pollOptions: jsonb("poll_options")
      .$type<{ option: string; votes: number }[]>()
      .default([]),
    isPinned: boolean("is_pinned").notNull().default(false),
    isDraft: boolean("is_draft").notNull().default(false),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    viewCount: integer("view_count").notNull().default(0),
    likeCount: integer("like_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("posts_community_id_idx").on(t.communityId),
    index("posts_is_pinned_idx").on(t.isPinned),
    index("posts_created_at_idx").on(t.createdAt),
    index("posts_type_idx").on(t.postType),
  ]
);

/* ─────────────────────────────────────────── */
/*  Comments                                   */
/* ─────────────────────────────────────────── */

export const communityCommentsTable = pgTable(
  "community_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => communityPostsTable.id, { onDelete: "cascade" }),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    authorEmail: text("author_email").notNull(),
    authorName: text("author_name"),
    content: text("content").notNull(),
    parentId: uuid("parent_id"),
    likeCount: integer("like_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("comments_post_id_idx").on(t.postId),
    index("comments_community_id_idx").on(t.communityId),
    index("comments_parent_id_idx").on(t.parentId),
  ]
);

/* ─────────────────────────────────────────── */
/*  Reactions                                  */
/* ─────────────────────────────────────────── */

export const communityReactionsTable = pgTable(
  "community_reactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    targetType: text("target_type", { enum: ["post", "comment"] }).notNull(),
    targetId: uuid("target_id").notNull(),
    authorEmail: text("author_email").notNull(),
    reactionType: text("reaction_type", {
      enum: ["like", "love", "fire", "clap", "celebrate"],
    })
      .notNull()
      .default("like"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("reactions_target_idx").on(t.targetType, t.targetId),
    index("reactions_author_idx").on(t.authorEmail),
  ]
);

/* ─────────────────────────────────────────── */
/*  Events                                     */
/* ─────────────────────────────────────────── */

export const communityEventsTable = pgTable(
  "community_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    eventType: text("event_type", { enum: ["online", "offline"] })
      .notNull()
      .default("online"),
    location: text("location"),
    meetingUrl: text("meeting_url"),
    coverImageUrl: text("cover_image_url"),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }),
    rsvpCount: integer("rsvp_count").notNull().default(0),
    maxAttendees: integer("max_attendees"),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("events_community_id_idx").on(t.communityId),
    index("events_start_time_idx").on(t.startTime),
  ]
);

/* ─────────────────────────────────────────── */
/*  Notifications                              */
/* ─────────────────────────────────────────── */

export const communityNotificationsTable = pgTable(
  "community_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    recipientEmail: text("recipient_email").notNull(),
    type: text("type", {
      enum: [
        "new_comment",
        "new_post",
        "mention",
        "event_reminder",
        "announcement",
      ],
    }).notNull(),
    title: text("title").notNull(),
    body: text("body"),
    isRead: boolean("is_read").notNull().default(false),
    referenceId: uuid("reference_id"),
    referenceType: text("reference_type"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("notifications_community_id_idx").on(t.communityId),
    index("notifications_recipient_idx").on(t.recipientEmail),
    index("notifications_is_read_idx").on(t.isRead),
  ]
);

/* ─────────────────────────────────────────── */
/*  Reports (Moderation)                       */
/* ─────────────────────────────────────────── */

export const communityReportsTable = pgTable(
  "community_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    reporterEmail: text("reporter_email").notNull(),
    targetType: text("target_type", {
      enum: ["post", "comment", "member"],
    }).notNull(),
    targetId: uuid("target_id").notNull(),
    reason: text("reason").notNull(),
    description: text("description"),
    status: text("status", { enum: ["pending", "resolved", "dismissed"] })
      .notNull()
      .default("pending"),
    resolvedBy: text("resolved_by"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("reports_community_id_idx").on(t.communityId),
    index("reports_status_idx").on(t.status),
  ]
);

/* ─────────────────────────────────────────── */
/*  Badges                                     */
/* ─────────────────────────────────────────── */

export const communityBadgesTable = pgTable(
  "community_badges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communitiesTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    iconEmoji: text("icon_emoji").notNull().default("🏆"),
    criteria: text("criteria"),
    pointsRequired: integer("points_required").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("badges_community_id_idx").on(t.communityId)]
);

/* ─────────────────────────────────────────── */
/*  Member Achievements                        */
/* ─────────────────────────────────────────── */

export const memberAchievementsTable = pgTable(
  "member_achievements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    badgeId: uuid("badge_id")
      .notNull()
      .references(() => communityBadgesTable.id, { onDelete: "cascade" }),
    earnedAt: timestamp("earned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("achievements_member_id_idx").on(t.memberId)]
);

/* ─────────────────────────────────────────── */
/*  Zod Schemas & Types                        */
/* ─────────────────────────────────────────── */

export const insertCommunitySchema = createInsertSchema(
  communitiesTable
).omit({
  id: true,
  totalMembers: true,
  totalPosts: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertCommunity = z.infer<typeof insertCommunitySchema>;
export type Community = typeof communitiesTable.$inferSelect;

export const insertCommunityMemberSchema = createInsertSchema(
  communityMembersTable
).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCommunityMember = z.infer<typeof insertCommunityMemberSchema>;
export type CommunityMember = typeof communityMembersTable.$inferSelect;

export const insertPostSchema = createInsertSchema(communityPostsTable).omit({
  id: true,
  viewCount: true,
  likeCount: true,
  commentCount: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertPost = z.infer<typeof insertPostSchema>;
export type CommunityPost = typeof communityPostsTable.$inferSelect;

export const insertCommentSchema = createInsertSchema(
  communityCommentsTable
).omit({
  id: true,
  likeCount: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type CommunityComment = typeof communityCommentsTable.$inferSelect;

export const insertEventSchema = createInsertSchema(communityEventsTable).omit({
  id: true,
  rsvpCount: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type CommunityEvent = typeof communityEventsTable.$inferSelect;

export const insertReportSchema = createInsertSchema(
  communityReportsTable
).omit({
  id: true,
  status: true,
  resolvedBy: true,
  resolvedAt: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertReport = z.infer<typeof insertReportSchema>;
export type CommunityReport = typeof communityReportsTable.$inferSelect;

export const insertBadgeSchema = createInsertSchema(communityBadgesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertBadge = z.infer<typeof insertBadgeSchema>;
export type CommunityBadge = typeof communityBadgesTable.$inferSelect;
