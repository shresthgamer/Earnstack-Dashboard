import {
  pgTable,
  text,
  integer,
  numeric,
  timestamp,
  uuid,
  boolean,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable } from "./products";

/* ─────────────────────────────────────────── */
/*  Courses                                    */
/* ─────────────────────────────────────────── */

export const coursesTable = pgTable(
  "courses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    description: text("description"),
    categoryId: uuid("category_id").references(() => categoriesTable.id),
    tags: text("tags").array().notNull().default([]),
    difficulty: text("difficulty", {
      enum: ["beginner", "intermediate", "advanced"],
    })
      .notNull()
      .default("beginner"),
    estimatedDuration: integer("estimated_duration"),
    thumbnailUrl: text("thumbnail_url"),
    trailerUrl: text("trailer_url"),
    status: text("status", { enum: ["draft", "published", "scheduled"] })
      .notNull()
      .default("draft"),
    visibility: text("visibility", {
      enum: ["public", "private", "unlisted"],
    })
      .notNull()
      .default("public"),
    pricingType: text("pricing_type", {
      enum: ["free", "paid", "subscription", "payment_plan"],
    })
      .notNull()
      .default("free"),
    price: numeric("price", { precision: 10, scale: 2 }),
    currency: text("currency").notNull().default("USD"),
    totalEnrollments: integer("total_enrollments").notNull().default(0),
    totalRevenue: numeric("total_revenue", { precision: 12, scale: 2 })
      .notNull()
      .default("0"),
    completionRate: numeric("completion_rate", { precision: 5, scale: 2 })
      .notNull()
      .default("0"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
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
    index("courses_status_idx").on(t.status),
    index("courses_category_id_idx").on(t.categoryId),
    index("courses_created_at_idx").on(t.createdAt),
  ]
);

/* ─────────────────────────────────────────── */
/*  Course Sections                            */
/* ─────────────────────────────────────────── */

export const courseSectionsTable = pgTable(
  "course_sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => coursesTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("course_sections_course_id_idx").on(t.courseId)]
);

/* ─────────────────────────────────────────── */
/*  Course Lessons                             */
/* ─────────────────────────────────────────── */

export const courseLessonsTable = pgTable(
  "course_lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => coursesTable.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => courseSectionsTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    lessonType: text("lesson_type", {
      enum: ["video", "text", "pdf", "audio", "live_session", "resource"],
    })
      .notNull()
      .default("video"),
    content: text("content"),
    videoUrl: text("video_url"),
    videoDuration: integer("video_duration"),
    position: integer("position").notNull().default(0),
    isFree: boolean("is_free").notNull().default(false),
    isDraft: boolean("is_draft").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("course_lessons_section_id_idx").on(t.sectionId),
    index("course_lessons_course_id_idx").on(t.courseId),
  ]
);

/* ─────────────────────────────────────────── */
/*  Course Resources                           */
/* ─────────────────────────────────────────── */

export const courseResourcesTable = pgTable("course_resources", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id")
    .notNull()
    .references(() => courseLessonsTable.id, { onDelete: "cascade" }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => coursesTable.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  url: text("url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ─────────────────────────────────────────── */
/*  Course Quizzes                             */
/* ─────────────────────────────────────────── */

export const courseQuizzesTable = pgTable("course_quizzes", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id").references(() => courseLessonsTable.id, {
    onDelete: "cascade",
  }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => coursesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  passingScore: integer("passing_score").notNull().default(70),
  timeLimit: integer("time_limit"),
  retakesAllowed: integer("retakes_allowed"),
  randomizeQuestions: boolean("randomize_questions").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* ─────────────────────────────────────────── */
/*  Quiz Questions                             */
/* ─────────────────────────────────────────── */

export const quizQuestionsTable = pgTable("quiz_questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  quizId: uuid("quiz_id")
    .notNull()
    .references(() => courseQuizzesTable.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  questionType: text("question_type", {
    enum: ["multiple_choice", "true_false", "short_answer"],
  })
    .notNull()
    .default("multiple_choice"),
  options: jsonb("options").$type<string[]>().default([]),
  correctAnswer: text("correct_answer"),
  explanation: text("explanation"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ─────────────────────────────────────────── */
/*  Enrollments                                */
/* ─────────────────────────────────────────── */

export const enrollmentsTable = pgTable(
  "enrollments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => coursesTable.id, { onDelete: "cascade" }),
    studentEmail: text("student_email").notNull(),
    studentName: text("student_name"),
    progress: integer("progress").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("enrollments_course_id_idx").on(t.courseId)]
);

/* ─────────────────────────────────────────── */
/*  Student Progress                           */
/* ─────────────────────────────────────────── */

export const studentProgressTable = pgTable(
  "student_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => enrollmentsTable.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => courseLessonsTable.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => coursesTable.id, { onDelete: "cascade" }),
    completed: boolean("completed").notNull().default(false),
    watchTime: integer("watch_time").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("student_progress_enrollment_id_idx").on(t.enrollmentId),
    index("student_progress_lesson_id_idx").on(t.lessonId),
  ]
);

/* ─────────────────────────────────────────── */
/*  Certificates                               */
/* ─────────────────────────────────────────── */

export const certificatesTable = pgTable("certificates", {
  id: uuid("id").primaryKey().defaultRandom(),
  enrollmentId: uuid("enrollment_id")
    .notNull()
    .references(() => enrollmentsTable.id, { onDelete: "cascade" }),
  courseId: uuid("course_id")
    .notNull()
    .references(() => coursesTable.id, { onDelete: "cascade" }),
  studentName: text("student_name").notNull(),
  studentEmail: text("student_email").notNull(),
  courseName: text("course_name").notNull(),
  verificationId: text("verification_id").notNull().unique(),
  issuedAt: timestamp("issued_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ─────────────────────────────────────────── */
/*  Zod Schemas & Types                        */
/* ─────────────────────────────────────────── */

export const insertCourseSchema = createInsertSchema(coursesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  totalEnrollments: true,
  totalRevenue: true,
  completionRate: true,
  publishedAt: true,
});
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof coursesTable.$inferSelect;

export const insertCourseSectionSchema = createInsertSchema(
  courseSectionsTable
).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCourseSection = z.infer<typeof insertCourseSectionSchema>;
export type CourseSection = typeof courseSectionsTable.$inferSelect;

export const insertCourseLessonSchema = createInsertSchema(
  courseLessonsTable
).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCourseLesson = z.infer<typeof insertCourseLessonSchema>;
export type CourseLesson = typeof courseLessonsTable.$inferSelect;

export const insertCourseResourceSchema = createInsertSchema(
  courseResourcesTable
).omit({ id: true, createdAt: true });
export type InsertCourseResource = z.infer<typeof insertCourseResourceSchema>;
export type CourseResource = typeof courseResourcesTable.$inferSelect;

export const insertCourseQuizSchema = createInsertSchema(
  courseQuizzesTable
).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCourseQuiz = z.infer<typeof insertCourseQuizSchema>;
export type CourseQuiz = typeof courseQuizzesTable.$inferSelect;

export const insertQuizQuestionSchema = createInsertSchema(
  quizQuestionsTable
).omit({ id: true, createdAt: true });
export type InsertQuizQuestion = z.infer<typeof insertQuizQuestionSchema>;
export type QuizQuestion = typeof quizQuestionsTable.$inferSelect;

export const insertEnrollmentSchema = createInsertSchema(
  enrollmentsTable
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
  lastAccessedAt: true,
});
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;
export type Enrollment = typeof enrollmentsTable.$inferSelect;

export const insertStudentProgressSchema = createInsertSchema(
  studentProgressTable
).omit({ id: true, createdAt: true, updatedAt: true, completedAt: true });
export type InsertStudentProgress = z.infer<typeof insertStudentProgressSchema>;
export type StudentProgress = typeof studentProgressTable.$inferSelect;

export const insertCertificateSchema = createInsertSchema(
  certificatesTable
).omit({ id: true, createdAt: true, issuedAt: true });
export type InsertCertificate = z.infer<typeof insertCertificateSchema>;
export type Certificate = typeof certificatesTable.$inferSelect;
