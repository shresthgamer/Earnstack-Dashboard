import { Router } from "express";
import { db } from "@workspace/db";
import {
  coursesTable,
  courseSectionsTable,
  courseLessonsTable,
  enrollmentsTable,
  certificatesTable,
  categoriesTable,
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
  sum,
} from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

/* ─────────────────────────────────────────── */
/*  Dashboard Stats                            */
/* ─────────────────────────────────────────── */

router.get("/courses/dashboard-stats", async (req, res): Promise<void> => {
  try {
    const [totals] = await db
      .select({
        totalCourses: count(),
        publishedCourses: sql<number>`count(*) filter (where ${coursesTable.status} = 'published')`,
        draftCourses: sql<number>`count(*) filter (where ${coursesTable.status} = 'draft')`,
        totalRevenue: sql<number>`coalesce(sum(${coursesTable.totalRevenue}), 0)`,
      })
      .from(coursesTable)
      .where(isNull(coursesTable.deletedAt));

    const [enrollmentTotals] = await db
      .select({
        totalStudents: count(),
        avgCompletion: sql<number>`coalesce(avg(${enrollmentsTable.progress}), 0)`,
      })
      .from(enrollmentsTable);

    res.json({
      totalCourses: Number(totals?.totalCourses ?? 0),
      publishedCourses: Number(totals?.publishedCourses ?? 0),
      draftCourses: Number(totals?.draftCourses ?? 0),
      totalStudents: Number(enrollmentTotals?.totalStudents ?? 0),
      completionRate: Number(enrollmentTotals?.avgCompletion ?? 0),
      totalRevenue: Number(totals?.totalRevenue ?? 0),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

/* ─────────────────────────────────────────── */
/*  List Courses                               */
/* ─────────────────────────────────────────── */

router.get("/courses", async (req, res): Promise<void> => {
  try {
    const { status, search, sortBy = "createdAt", sortOrder = "desc", page = 1, limit = 50 } = req.query as any;

    const conditions = [isNull(coursesTable.deletedAt)];
    if (status && status !== "all") {
      conditions.push(eq(coursesTable.status, status));
    }
    if (search) {
      conditions.push(like(coursesTable.title, `%${search}%`));
    }

    const orderCol =
      sortBy === "enrollments" ? coursesTable.totalEnrollments :
      sortBy === "revenue"     ? coursesTable.totalRevenue :
      sortBy === "title"       ? coursesTable.title :
                                 coursesTable.createdAt;

    const orderFn = sortOrder === "asc" ? asc : desc;

    const pageNum  = parseInt(String(page), 10)  || 1;
    const limitNum = parseInt(String(limit), 10) || 50;
    const offset   = (pageNum - 1) * limitNum;

    const [courses, [{ total }]] = await Promise.all([
      db
        .select({
          id:               coursesTable.id,
          title:            coursesTable.title,
          subtitle:         coursesTable.subtitle,
          description:      coursesTable.description,
          categoryId:       coursesTable.categoryId,
          categoryName:     categoriesTable.name,
          tags:             coursesTable.tags,
          difficulty:       coursesTable.difficulty,
          estimatedDuration:coursesTable.estimatedDuration,
          thumbnailUrl:     coursesTable.thumbnailUrl,
          trailerUrl:       coursesTable.trailerUrl,
          status:           coursesTable.status,
          visibility:       coursesTable.visibility,
          pricingType:      coursesTable.pricingType,
          price:            coursesTable.price,
          currency:         coursesTable.currency,
          totalEnrollments: coursesTable.totalEnrollments,
          totalRevenue:     coursesTable.totalRevenue,
          completionRate:   coursesTable.completionRate,
          publishedAt:      coursesTable.publishedAt,
          scheduledAt:      coursesTable.scheduledAt,
          createdAt:        coursesTable.createdAt,
          updatedAt:        coursesTable.updatedAt,
        })
        .from(coursesTable)
        .leftJoin(categoriesTable, eq(coursesTable.categoryId, categoriesTable.id))
        .where(and(...conditions))
        .orderBy(orderFn(orderCol))
        .limit(limitNum)
        .offset(offset),
      db
        .select({ total: count() })
        .from(coursesTable)
        .where(and(...conditions)),
    ]);

    res.json({
      courses: courses.map((c) => ({
        ...c,
        price: c.price != null ? Number(c.price) : null,
        totalRevenue: Number(c.totalRevenue),
        completionRate: Number(c.completionRate),
      })),
      total: Number(total),
      page: pageNum,
      limit: limitNum,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list courses" });
  }
});

/* ─────────────────────────────────────────── */
/*  Create Course                              */
/* ─────────────────────────────────────────── */

router.post("/courses", async (req, res): Promise<void> => {
  try {
    const body = req.body;
    if (!body.title?.trim()) {
      res.status(400).json({ error: "Title is required" });
      return;
    }

    const [course] = await db
      .insert(coursesTable)
      .values({
        title:            body.title.trim(),
        subtitle:         body.subtitle   || null,
        description:      body.description || null,
        categoryId:       body.categoryId  || null,
        tags:             body.tags        || [],
        difficulty:       body.difficulty  || "beginner",
        estimatedDuration:body.estimatedDuration || null,
        thumbnailUrl:     body.thumbnailUrl  || null,
        trailerUrl:       body.trailerUrl    || null,
        status:           body.status        || "draft",
        visibility:       body.visibility    || "public",
        pricingType:      body.pricingType   || "free",
        price:            body.price         || null,
        currency:         body.currency      || "USD",
        scheduledAt:      body.scheduledAt   || null,
      })
      .returning();

    if (course.status === "published") {
      await db.update(coursesTable).set({ publishedAt: new Date() }).where(eq(coursesTable.id, course.id));
    }

    res.status(201).json({
      ...course,
      price: course.price != null ? Number(course.price) : null,
      totalRevenue: Number(course.totalRevenue),
      completionRate: Number(course.completionRate),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create course" });
  }
});

/* ─────────────────────────────────────────── */
/*  Get Course                                 */
/* ─────────────────────────────────────────── */

router.get("/courses/:id", async (req, res): Promise<void> => {
  try {
    const { id } = req.params;
    const [course] = await db
      .select({
        id:               coursesTable.id,
        title:            coursesTable.title,
        subtitle:         coursesTable.subtitle,
        description:      coursesTable.description,
        categoryId:       coursesTable.categoryId,
        categoryName:     categoriesTable.name,
        tags:             coursesTable.tags,
        difficulty:       coursesTable.difficulty,
        estimatedDuration:coursesTable.estimatedDuration,
        thumbnailUrl:     coursesTable.thumbnailUrl,
        trailerUrl:       coursesTable.trailerUrl,
        status:           coursesTable.status,
        visibility:       coursesTable.visibility,
        pricingType:      coursesTable.pricingType,
        price:            coursesTable.price,
        currency:         coursesTable.currency,
        totalEnrollments: coursesTable.totalEnrollments,
        totalRevenue:     coursesTable.totalRevenue,
        completionRate:   coursesTable.completionRate,
        publishedAt:      coursesTable.publishedAt,
        scheduledAt:      coursesTable.scheduledAt,
        createdAt:        coursesTable.createdAt,
        updatedAt:        coursesTable.updatedAt,
      })
      .from(coursesTable)
      .leftJoin(categoriesTable, eq(coursesTable.categoryId, categoriesTable.id))
      .where(and(eq(coursesTable.id, id), isNull(coursesTable.deletedAt)));

    if (!course) { res.status(404).json({ error: "Course not found" }); return; }

    res.json({
      ...course,
      price: course.price != null ? Number(course.price) : null,
      totalRevenue: Number(course.totalRevenue),
      completionRate: Number(course.completionRate),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get course" });
  }
});

/* ─────────────────────────────────────────── */
/*  Update Course                              */
/* ─────────────────────────────────────────── */

router.put("/courses/:id", async (req, res): Promise<void> => {
  try {
    const { id } = req.params;
    const body = req.body;

    const updates: any = {};
    const fields = ["title","subtitle","description","categoryId","tags","difficulty","estimatedDuration","thumbnailUrl","trailerUrl","status","visibility","pricingType","price","currency","scheduledAt"];
    fields.forEach((f) => { if (f in body) updates[f] = body[f] || null; });
    if ("title" in body) updates.title = body.title;
    if ("tags" in body) updates.tags = body.tags ?? [];
    if ("status" in body && body.status === "published") updates.publishedAt = new Date();

    const [updated] = await db
      .update(coursesTable)
      .set(updates)
      .where(and(eq(coursesTable.id, id), isNull(coursesTable.deletedAt)))
      .returning();

    if (!updated) { res.status(404).json({ error: "Course not found" }); return; }

    res.json({
      ...updated,
      price: updated.price != null ? Number(updated.price) : null,
      totalRevenue: Number(updated.totalRevenue),
      completionRate: Number(updated.completionRate),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update course" });
  }
});

/* ─────────────────────────────────────────── */
/*  Delete Course                              */
/* ─────────────────────────────────────────── */

router.delete("/courses/:id", async (req, res): Promise<void> => {
  try {
    await db
      .update(coursesTable)
      .set({ deletedAt: new Date() })
      .where(and(eq(coursesTable.id, req.params.id), isNull(coursesTable.deletedAt)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete course" });
  }
});

/* ─────────────────────────────────────────── */
/*  Get Curriculum                             */
/* ─────────────────────────────────────────── */

router.get("/courses/:id/curriculum", async (req, res): Promise<void> => {
  try {
    const { id } = req.params;

    const [course] = await db
      .select({ id: coursesTable.id, title: coursesTable.title })
      .from(coursesTable)
      .where(and(eq(coursesTable.id, id), isNull(coursesTable.deletedAt)));
    if (!course) { res.status(404).json({ error: "Course not found" }); return; }

    const sections = await db
      .select()
      .from(courseSectionsTable)
      .where(eq(courseSectionsTable.courseId, id))
      .orderBy(asc(courseSectionsTable.position));

    const lessons = await db
      .select()
      .from(courseLessonsTable)
      .where(eq(courseLessonsTable.courseId, id))
      .orderBy(asc(courseLessonsTable.position));

    const sectionsWithLessons = sections.map((s) => ({
      ...s,
      lessons: lessons.filter((l) => l.sectionId === s.id),
    }));

    const totalLessons   = lessons.length;
    const totalDuration  = lessons.reduce((sum, l) => sum + (l.videoDuration ?? 0), 0);

    res.json({ id: course.id, title: course.title, sections: sectionsWithLessons, totalLessons, totalDuration });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get curriculum" });
  }
});

/* ─────────────────────────────────────────── */
/*  Sections CRUD                              */
/* ─────────────────────────────────────────── */

router.post("/courses/:courseId/sections", async (req, res): Promise<void> => {
  try {
    const { courseId } = req.params;
    const { title, description } = req.body;
    if (!title?.trim()) { res.status(400).json({ error: "Title is required" }); return; }

    const existing = await db
      .select({ pos: courseSectionsTable.position })
      .from(courseSectionsTable)
      .where(eq(courseSectionsTable.courseId, courseId))
      .orderBy(desc(courseSectionsTable.position))
      .limit(1);

    const position = (existing[0]?.pos ?? -1) + 1;

    const [section] = await db
      .insert(courseSectionsTable)
      .values({ courseId, title: title.trim(), description: description || null, position })
      .returning();

    res.status(201).json(section);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create section" });
  }
});

router.put("/courses/:courseId/sections/:sectionId", async (req, res): Promise<void> => {
  try {
    const { courseId, sectionId } = req.params;
    const { title, description, position } = req.body;

    const [updated] = await db
      .update(courseSectionsTable)
      .set({
        ...(title       !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(position    !== undefined && { position }),
      })
      .where(and(eq(courseSectionsTable.id, sectionId), eq(courseSectionsTable.courseId, courseId)))
      .returning();

    if (!updated) { res.status(404).json({ error: "Section not found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update section" });
  }
});

router.delete("/courses/:courseId/sections/:sectionId", async (req, res): Promise<void> => {
  try {
    const { courseId, sectionId } = req.params;
    await db
      .delete(courseSectionsTable)
      .where(and(eq(courseSectionsTable.id, sectionId), eq(courseSectionsTable.courseId, courseId)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete section" });
  }
});

/* ─────────────────────────────────────────── */
/*  Lessons CRUD                               */
/* ─────────────────────────────────────────── */

router.post("/courses/:courseId/sections/:sectionId/lessons", async (req, res): Promise<void> => {
  try {
    const { courseId, sectionId } = req.params;
    const { title, description, lessonType, content, videoUrl, videoDuration, isFree, isDraft } = req.body;
    if (!title?.trim()) { res.status(400).json({ error: "Title is required" }); return; }

    const existing = await db
      .select({ pos: courseLessonsTable.position })
      .from(courseLessonsTable)
      .where(eq(courseLessonsTable.sectionId, sectionId))
      .orderBy(desc(courseLessonsTable.position))
      .limit(1);

    const position = (existing[0]?.pos ?? -1) + 1;

    const [lesson] = await db
      .insert(courseLessonsTable)
      .values({
        courseId, sectionId,
        title: title.trim(),
        description: description || null,
        lessonType: lessonType || "video",
        content: content || null,
        videoUrl: videoUrl || null,
        videoDuration: videoDuration || null,
        isFree: isFree ?? false,
        isDraft: isDraft ?? false,
        position,
      })
      .returning();

    res.status(201).json(lesson);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create lesson" });
  }
});

router.put("/courses/:courseId/lessons/:lessonId", async (req, res): Promise<void> => {
  try {
    const { courseId, lessonId } = req.params;
    const body = req.body;
    const fields = ["title","description","lessonType","content","videoUrl","videoDuration","isFree","isDraft","position"];
    const updates: any = {};
    fields.forEach((f) => { if (f in body) updates[f] = body[f]; });

    const [updated] = await db
      .update(courseLessonsTable)
      .set(updates)
      .where(and(eq(courseLessonsTable.id, lessonId), eq(courseLessonsTable.courseId, courseId)))
      .returning();

    if (!updated) { res.status(404).json({ error: "Lesson not found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to update lesson" });
  }
});

router.delete("/courses/:courseId/lessons/:lessonId", async (req, res): Promise<void> => {
  try {
    const { courseId, lessonId } = req.params;
    await db
      .delete(courseLessonsTable)
      .where(and(eq(courseLessonsTable.id, lessonId), eq(courseLessonsTable.courseId, courseId)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to delete lesson" });
  }
});

/* ─────────────────────────────────────────── */
/*  Course Analytics                           */
/* ─────────────────────────────────────────── */

router.get("/courses/:id/analytics/:period", async (req, res): Promise<void> => {
  try {
    const { id } = req.params;
    const [course] = await db
      .select({
        id: coursesTable.id,
        totalEnrollments: coursesTable.totalEnrollments,
        totalRevenue: coursesTable.totalRevenue,
        completionRate: coursesTable.completionRate,
      })
      .from(coursesTable)
      .where(and(eq(coursesTable.id, id), isNull(coursesTable.deletedAt)));

    if (!course) { res.status(404).json({ error: "Course not found" }); return; }

    const enrollments = await db
      .select({ progress: enrollmentsTable.progress, createdAt: enrollmentsTable.createdAt })
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.courseId, id))
      .orderBy(asc(enrollmentsTable.createdAt));

    const activeStudents = enrollments.filter((e) => e.progress > 0 && e.progress < 100).length;

    const now = new Date();
    const enrollmentChart = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (29 - i));
      const dateStr = d.toISOString().split("T")[0];
      const dayEnrollments = enrollments.filter((e) => e.createdAt.toISOString().split("T")[0] === dateStr).length;
      return { date: dateStr, revenue: 0, sales: dayEnrollments };
    });

    res.json({
      courseId: id,
      enrollments: Number(course.totalEnrollments),
      activeStudents,
      completionRate: Number(course.completionRate),
      revenue: Number(course.totalRevenue),
      watchTime: 0,
      enrollmentChart,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get analytics" });
  }
});

/* ─────────────────────────────────────────── */
/*  Enroll Student                             */
/* ─────────────────────────────────────────── */

router.post("/courses/:id/enroll", async (req, res): Promise<void> => {
  try {
    const { id } = req.params;
    const { studentEmail, studentName } = req.body;
    if (!studentEmail) { res.status(400).json({ error: "Student email is required" }); return; }

    const [enrollment] = await db
      .insert(enrollmentsTable)
      .values({ courseId: id, studentEmail, studentName: studentName || null, progress: 0 })
      .returning();

    await db
      .update(coursesTable)
      .set({ totalEnrollments: sql`${coursesTable.totalEnrollments} + 1` })
      .where(eq(coursesTable.id, id));

    res.status(201).json(enrollment);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to enroll student" });
  }
});

/* ─────────────────────────────────────────── */
/*  List Enrollments                           */
/* ─────────────────────────────────────────── */

router.get("/courses/:id/enrollments", async (req, res): Promise<void> => {
  try {
    const { id } = req.params;
    const limit = parseInt(String(req.query.limit ?? "50"), 10);
    const enrollments = await db
      .select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.courseId, id))
      .orderBy(desc(enrollmentsTable.createdAt))
      .limit(limit);
    res.json(enrollments);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list enrollments" });
  }
});

/* ─────────────────────────────────────────── */
/*  Certificate                                */
/* ─────────────────────────────────────────── */

router.get("/certificates/:verificationId", async (req, res): Promise<void> => {
  try {
    const [cert] = await db
      .select()
      .from(certificatesTable)
      .where(eq(certificatesTable.verificationId, req.params.verificationId));
    if (!cert) { res.status(404).json({ error: "Certificate not found" }); return; }
    res.json(cert);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get certificate" });
  }
});

export default router;
