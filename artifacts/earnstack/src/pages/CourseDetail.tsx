import { useState, useRef, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useGetCourse,
  useGetCourseCurriculum,
  useGetCourseAnalytics,
  useListCourseEnrollments,
  useDeleteCourse,
  useCreateCourseSection,
  useCreateCourseLesson,
  useDeleteCourseSection,
  useDeleteCourseLesson,
  useUpdateCourseLesson,
  useUpdateCourseSection,
  getGetCourseQueryKey,
  getGetCourseCurriculumQueryKey,
  getGetCourseAnalyticsQueryKey,
  getListCourseEnrollmentsQueryKey,
  getListCoursesQueryKey,
  getGetCourseDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft, Pencil, Trash2, GraduationCap, Users, Clock,
  BarChart2, Video, FileText, File, Music, Radio,
  Download, ChevronDown, Plus, AlertCircle,
  Globe, Lock, EyeOff, TrendingUp, Save, X, GripVertical,
  CheckCircle2, Loader2, Upload, Link2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

/* ─────────────────────────────────────────── */
/*  Config                                     */
/* ─────────────────────────────────────────── */

const LESSON_TYPES = [
  { value: "video",        label: "Video",        icon: Video,     color: "text-orange-400 bg-orange-500/15 border-orange-500/20",  emoji: "🎥" },
  { value: "text",         label: "Text",         icon: FileText,  color: "text-blue-400 bg-blue-500/15 border-blue-500/20",        emoji: "📝" },
  { value: "pdf",          label: "PDF",          icon: File,      color: "text-rose-400 bg-rose-500/15 border-rose-500/20",        emoji: "📄" },
  { value: "audio",        label: "Audio",        icon: Music,     color: "text-pink-400 bg-pink-500/15 border-pink-500/20",        emoji: "🎧" },
  { value: "live_session", label: "Live",         icon: Radio,     color: "text-violet-400 bg-violet-500/15 border-violet-500/20",  emoji: "📡" },
  { value: "resource",     label: "Resource",     icon: Download,  color: "text-teal-400 bg-teal-500/15 border-teal-500/20",        emoji: "📦" },
] as const;

const DIFF_CONFIG: Record<string, { label: string; color: string }> = {
  beginner:     { label: "Beginner",     color: "text-emerald-400" },
  intermediate: { label: "Intermediate", color: "text-amber-400"   },
  advanced:     { label: "Advanced",     color: "text-rose-400"    },
};
const VISIBILITY_ICONS: Record<string, any> = { public: Globe, unlisted: EyeOff, private: Lock };

/* ─────────────────────────────────────────── */
/*  Types                                      */
/* ─────────────────────────────────────────── */

type LessonEdit = {
  id: string; courseId: string; sectionId: string;
  title: string; description: string; lessonType: string;
  content: string; videoUrl: string; videoDuration: string;
  isFree: boolean; isDraft: boolean;
  attachedFiles: { name: string; size: string; url?: string }[];
};

/* ─────────────────────────────────────────── */
/*  CourseDetail                               */
/* ─────────────────────────────────────────── */

export function CourseDetail({ id }: { id: string }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab]  = useState<"curriculum"|"analytics"|"students">("curriculum");
  const [period] = useState<"7d"|"30d"|"90d"|"1y">("30d");

  /* ── Add section / lesson ── */
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [addingLesson, setAddingLesson] = useState<string | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonType, setNewLessonType] = useState("video");

  /* ── Inline section rename ── */
  const [renamingSectionId, setRenamingSectionId] = useState<string | null>(null);
  const [renamingTitle, setRenamingTitle] = useState("");

  /* ── Lesson editor ── */
  const [editingLesson, setEditingLesson] = useState<LessonEdit | null>(null);
  const [lessonSaving, setLessonSaving] = useState(false);

  /* ── Drag-and-drop ── */
  const [draggingSectionId, setDraggingSectionId] = useState<string | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);
  const [draggingLessonId, setDraggingLessonId] = useState<{ lessonId: string; sectionId: string } | null>(null);
  const [dragOverLessonId, setDragOverLessonId] = useState<string | null>(null);

  /* ── File drop on lesson ── */
  const [fileDropLesson, setFileDropLesson] = useState<string | null>(null);

  const { data: course, isLoading: courseLoading } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: getGetCourseQueryKey(id) },
  });
  const { data: curriculum, isLoading: curriculumLoading } = useGetCourseCurriculum(id, {
    query: { enabled: !!id && activeTab === "curriculum", queryKey: getGetCourseCurriculumQueryKey(id) },
  });
  const { data: analytics, isLoading: analyticsLoading } = useGetCourseAnalytics(id, period, {
    query: { enabled: !!id && activeTab === "analytics", queryKey: getGetCourseAnalyticsQueryKey(id, period) },
  });
  const { data: enrollments, isLoading: enrollmentsLoading } = useListCourseEnrollments(id, {
    query: { enabled: !!id && activeTab === "students", queryKey: getListCourseEnrollmentsQueryKey(id) },
  });

  const deleteCourse    = useDeleteCourse();
  const createSection   = useCreateCourseSection();
  const createLesson    = useCreateCourseLesson();
  const deleteSection   = useDeleteCourseSection();
  const deleteLesson    = useDeleteCourseLesson();
  const updateLesson    = useUpdateCourseLesson();
  const updateSection   = useUpdateCourseSection();

  const invalidateCurriculum = () => queryClient.invalidateQueries({ queryKey: getGetCourseCurriculumQueryKey(id) });

  /* ── Section actions ── */
  const toggleSection = (sid: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      next.has(sid) ? next.delete(sid) : next.add(sid);
      return next;
    });
  };

  const handleDelete = () => {
    if (!confirm("Delete this course?")) return;
    deleteCourse.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCourseDashboardStatsQueryKey() });
        setLocation("/courses");
      },
    });
  };

  const handleAddSection = () => {
    if (!newSectionTitle.trim()) return;
    createSection.mutate({ courseId: id, data: { title: newSectionTitle.trim() } }, {
      onSuccess: () => {
        invalidateCurriculum();
        setNewSectionTitle(""); setAddingSection(false);
      },
    });
  };

  const handleRenameSection = (sectionId: string) => {
    if (!renamingTitle.trim()) { setRenamingSectionId(null); return; }
    updateSection.mutate({ courseId: id, sectionId, data: { title: renamingTitle.trim() } }, {
      onSuccess: () => { invalidateCurriculum(); setRenamingSectionId(null); },
    });
  };

  const handleDeleteSection = (sectionId: string) => {
    if (!confirm("Delete this section and all its lessons?")) return;
    deleteSection.mutate({ courseId: id, sectionId }, { onSuccess: invalidateCurriculum });
  };

  /* ── Lesson actions ── */
  const handleAddLesson = (sectionId: string) => {
    if (!newLessonTitle.trim()) return;
    createLesson.mutate({ courseId: id, sectionId, data: { title: newLessonTitle.trim(), lessonType: newLessonType as any } }, {
      onSuccess: () => {
        invalidateCurriculum();
        setNewLessonTitle(""); setAddingLesson(null);
        setExpandedSections((prev) => new Set([...prev, sectionId]));
      },
    });
  };

  const handleDeleteLesson = (lessonId: string) => {
    if (!confirm("Delete this lesson?")) return;
    deleteLesson.mutate({ courseId: id, lessonId }, { onSuccess: invalidateCurriculum });
  };

  /* ── Open lesson editor ── */
  const openLessonEditor = (lesson: any) => {
    setEditingLesson({
      id: lesson.id,
      courseId: id,
      sectionId: lesson.sectionId,
      title: lesson.title ?? "",
      description: lesson.description ?? "",
      lessonType: lesson.lessonType ?? "video",
      content: lesson.content ?? "",
      videoUrl: lesson.videoUrl ?? "",
      videoDuration: lesson.videoDuration != null ? String(lesson.videoDuration) : "",
      isFree: lesson.isFree ?? false,
      isDraft: lesson.isDraft ?? false,
      attachedFiles: [],
    });
  };

  const handleSaveLesson = async () => {
    if (!editingLesson) return;
    setLessonSaving(true);
    updateLesson.mutate({
      courseId: id,
      lessonId: editingLesson.id,
      data: {
        title: editingLesson.title,
        description: editingLesson.description || undefined,
        lessonType: editingLesson.lessonType as any,
        content: editingLesson.content || undefined,
        videoUrl: editingLesson.videoUrl || undefined,
        videoDuration: editingLesson.videoDuration ? parseInt(editingLesson.videoDuration) : undefined,
        isFree: editingLesson.isFree,
        isDraft: editingLesson.isDraft,
      },
    }, {
      onSuccess: () => {
        invalidateCurriculum();
        setEditingLesson(null);
        setLessonSaving(false);
      },
      onError: () => setLessonSaving(false),
    });
  };

  /* ── Drag-drop: sections ── */
  const handleSectionDragStart = (e: React.DragEvent, sectionId: string) => {
    setDraggingSectionId(sectionId);
    e.dataTransfer.effectAllowed = "move";
  };
  const handleSectionDragOver = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverSectionId(sectionId);
  };
  const handleSectionDrop = (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault();
    setDragOverSectionId(null);
    if (!draggingSectionId || draggingSectionId === targetSectionId || !curriculum) return;
    const sections = [...(curriculum.sections ?? [])];
    const fromIdx = sections.findIndex((s) => s.id === draggingSectionId);
    const toIdx   = sections.findIndex((s) => s.id === targetSectionId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = sections.splice(fromIdx, 1);
    sections.splice(toIdx, 0, moved);
    sections.forEach((s, i) => {
      if (s.position !== i) {
        updateSection.mutate({ courseId: id, sectionId: s.id, data: { title: s.title, position: i } });
      }
    });
    setTimeout(invalidateCurriculum, 400);
    setDraggingSectionId(null);
  };

  /* ── Drag-drop: lessons ── */
  const handleLessonDragStart = (e: React.DragEvent, lessonId: string, sectionId: string) => {
    e.stopPropagation();
    setDraggingLessonId({ lessonId, sectionId });
    e.dataTransfer.effectAllowed = "move";
  };
  const handleLessonDragOver = (e: React.DragEvent, lessonId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverLessonId(lessonId);
  };
  const handleLessonDrop = (e: React.DragEvent, targetLessonId: string, targetSectionId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverLessonId(null);
    if (!draggingLessonId || draggingLessonId.lessonId === targetLessonId || !curriculum) return;
    const section = curriculum.sections.find((s) => s.id === targetSectionId);
    if (!section) return;
    const lessons = [...section.lessons];
    const fromIdx = lessons.findIndex((l) => l.id === draggingLessonId.lessonId);
    const toIdx   = lessons.findIndex((l) => l.id === targetLessonId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = lessons.splice(fromIdx, 1);
    lessons.splice(toIdx, 0, moved);
    lessons.forEach((l, i) => {
      if (l.position !== i) {
        updateLesson.mutate({ courseId: id, lessonId: l.id, data: { title: l.title, lessonType: l.lessonType as any, position: i } });
      }
    });
    setTimeout(invalidateCurriculum, 400);
    setDraggingLessonId(null);
  };

  /* ── File drop on lesson ── */
  const handleFileDrop = (e: React.DragEvent, lesson: any) => {
    e.preventDefault();
    setFileDropLesson(null);
    const files = Array.from(e.dataTransfer.files);
    if (!files.length) return;
    openLessonEditor({
      ...lesson,
      attachedFiles: files.map((f) => ({
        name: f.name,
        size: f.size > 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : `${(f.size / 1024).toFixed(0)} KB`,
      })),
    });
    setEditingLesson((prev) => prev ? {
      ...prev,
      attachedFiles: files.map((f) => ({
        name: f.name,
        size: f.size > 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : `${(f.size / 1024).toFixed(0)} KB`,
      })),
    } : null);
  };

  /* ── Loading / error states ── */
  if (courseLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!course) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center gap-4 py-20">
          <AlertCircle className="w-12 h-12 text-destructive" />
          <h2 className="text-xl font-semibold">Course not found</h2>
          <Link href="/courses"><Button variant="outline"><ArrowLeft className="w-4 h-4 mr-2" />Back to Courses</Button></Link>
        </div>
      </AppLayout>
    );
  }

  const diff   = DIFF_CONFIG[course.difficulty]    ?? DIFF_CONFIG.beginner;
  const VisIcon = VISIBILITY_ICONS[course.visibility] ?? Globe;

  return (
    <AppLayout>
      <div className="flex flex-col gap-8">

        {/* Back */}
        <Link href="/courses">
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />Back to Courses
          </button>
        </Link>

        {/* ── Header ── */}
        <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card p-7">
          <div className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-primary/8 blur-3xl" />
          <div className="relative flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0">
                {course.thumbnailUrl
                  ? <img src={course.thumbnailUrl} className="w-full h-full rounded-2xl object-cover" alt={course.title} />
                  : <GraduationCap className="w-7 h-7 text-primary" />
                }
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold">{course.title}</h1>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${{
                    published: "bg-primary/20 text-primary border border-primary/30",
                    draft: "bg-muted text-muted-foreground border border-border",
                    scheduled: "bg-accent/20 text-accent border border-accent/30",
                  }[course.status] ?? ""}`}>{course.status}</span>
                </div>
                {course.subtitle && <p className="text-muted-foreground mt-1">{course.subtitle}</p>}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <Badge variant="secondary" className={diff.color}>{diff.label}</Badge>
                  {course.estimatedDuration && <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />{course.estimatedDuration}h</Badge>}
                  <Badge variant="outline"><VisIcon className="w-3 h-3 mr-1" />{course.visibility}</Badge>
                  <span className="text-xs text-muted-foreground">{course.pricingType === "free" ? "Free" : `$${course.price}`}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href={`/courses/${id}/edit`}>
                <Button variant="outline" className="gap-2 border-border/60"><Pencil className="w-4 h-4" />Edit</Button>
              </Link>
              <Button variant="destructive" onClick={handleDelete} className="gap-2">
                <Trash2 className="w-4 h-4" />Delete
              </Button>
            </div>
          </div>
        </div>

        {/* ── Metric Cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { title: "Students",   value: course.totalEnrollments.toLocaleString(), icon: Users     },
            { title: "Completion", value: `${Number(course.completionRate).toFixed(0)}%`, icon: TrendingUp },
            { title: "Revenue",    value: `$${Number(course.totalRevenue).toLocaleString()}`, icon: BarChart2 },
            { title: "Duration",   value: course.estimatedDuration ? `${course.estimatedDuration}h` : "—", icon: Clock },
          ].map((s, i) => (
            <motion.div key={s.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground">{s.title}</CardTitle>
                  <s.icon className="w-4 h-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-2xl font-bold">{s.value}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div className="flex gap-1 border-b border-border/60">
          {(["curriculum","analytics","students"] as const).map((t) => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                activeTab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {t}
            </button>
          ))}
        </div>

        {/* ── Tab Content ── */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>

            {/* ─── Curriculum Tab ─── */}
            {activeTab === "curriculum" && (
              <div className="space-y-3">
                {/* Tip banner */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 border border-border/40 rounded-lg px-4 py-2.5">
                  <GripVertical className="w-3.5 h-3.5 shrink-0" />
                  Drag sections or lessons to reorder. Click a lesson to edit its content, type, and settings. Drop files onto a lesson to attach resources.
                </div>

                {curriculumLoading
                  ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
                  : (curriculum?.sections ?? []).map((section) => {
                    const expanded = expandedSections.has(section.id);
                    const isDragOver = dragOverSectionId === section.id;
                    const isDragging = draggingSectionId === section.id;

                    return (
                      <div
                        key={section.id}
                        draggable
                        onDragStart={(e) => handleSectionDragStart(e, section.id)}
                        onDragEnd={() => { setDraggingSectionId(null); setDragOverSectionId(null); }}
                        onDragOver={(e) => handleSectionDragOver(e, section.id)}
                        onDrop={(e) => handleSectionDrop(e, section.id)}
                        className={`rounded-xl border bg-card overflow-hidden transition-all duration-200 ${
                          isDragging ? "opacity-40 scale-[0.99]" : ""
                        } ${isDragOver && !isDragging ? "border-primary/60 shadow-lg shadow-primary/10" : "border-border/60"}`}
                      >
                        {/* Section header */}
                        <div className="flex items-center gap-2 px-4 py-3 group">
                          {/* Drag handle */}
                          <GripVertical className="w-4 h-4 text-muted-foreground/40 shrink-0 cursor-grab active:cursor-grabbing" />

                          {/* Expand toggle */}
                          <button onClick={() => toggleSection(section.id)} className="flex items-center gap-2 flex-1 text-left min-w-0">
                            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${expanded ? "" : "-rotate-90"}`} />
                            {renamingSectionId === section.id ? (
                              <input
                                autoFocus
                                value={renamingTitle}
                                onChange={(e) => setRenamingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === "Enter") handleRenameSection(section.id);
                                  if (e.key === "Escape") setRenamingSectionId(null);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="flex-1 bg-transparent text-sm font-semibold outline-none border-b border-primary"
                              />
                            ) : (
                              <span className="font-semibold text-sm truncate">{section.title}</span>
                            )}
                            <span className="text-xs text-muted-foreground shrink-0">{section.lessons.length} lesson{section.lessons.length !== 1 ? "s" : ""}</span>
                          </button>

                          {/* Section actions */}
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                            {renamingSectionId === section.id ? (
                              <>
                                <button onClick={() => handleRenameSection(section.id)}
                                  className="w-6 h-6 rounded flex items-center justify-center text-primary hover:bg-primary/10 transition-colors">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => setRenamingSectionId(null)}
                                  className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <button onClick={(e) => { e.stopPropagation(); setRenamingSectionId(section.id); setRenamingTitle(section.title); }}
                                className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                            <button onClick={(e) => { e.stopPropagation(); handleDeleteSection(section.id); }}
                              className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Lessons */}
                        <AnimatePresence>
                          {expanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                              <div className="border-t border-border/40">
                                {section.lessons.map((lesson) => {
                                  const lt = LESSON_TYPES.find((t) => t.value === lesson.lessonType) ?? LESSON_TYPES[0];
                                  const LIcon = lt.icon;
                                  const isEditing = editingLesson?.id === lesson.id;
                                  const isDraggingLesson = draggingLessonId?.lessonId === lesson.id;
                                  const isDragOverLesson = dragOverLessonId === lesson.id;
                                  const isFileHover = fileDropLesson === lesson.id;

                                  return (
                                    <div key={lesson.id}>
                                      {/* Lesson row */}
                                      <div
                                        draggable
                                        onDragStart={(e) => handleLessonDragStart(e, lesson.id, section.id)}
                                        onDragEnd={() => { setDraggingLessonId(null); setDragOverLessonId(null); }}
                                        onDragOver={(e) => handleLessonDragOver(e, lesson.id)}
                                        onDrop={(e) => handleLessonDrop(e, lesson.id, section.id)}
                                        onDragEnter={(e) => {
                                          if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setFileDropLesson(lesson.id); }
                                        }}
                                        onDragLeave={() => setFileDropLesson(null)}
                                        className={`flex items-center gap-3 pl-10 pr-4 py-3 border-b border-border/20 last:border-0 transition-colors group/lesson cursor-pointer ${
                                          isEditing ? "bg-primary/5 border-l-2 border-l-primary" :
                                          isDraggingLesson ? "opacity-40" :
                                          isDragOverLesson ? "bg-muted/40" :
                                          isFileHover ? "bg-primary/10 border-2 border-dashed border-primary/60" :
                                          "hover:bg-muted/10"
                                        }`}
                                        onClick={() => isEditing ? setEditingLesson(null) : openLessonEditor(lesson)}
                                      >
                                        <GripVertical className="w-3.5 h-3.5 text-muted-foreground/30 shrink-0 cursor-grab" onClick={(e) => e.stopPropagation()} />
                                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${lt.color}`}>
                                          <LIcon className="w-3.5 h-3.5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-medium truncate">{lesson.title}</p>
                                          <p className="text-xs text-muted-foreground capitalize">{lt.label}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          {lesson.isFree && <span className="text-[10px] font-medium text-primary border border-primary/30 rounded-full px-2 py-0.5 bg-primary/10">Free</span>}
                                          {lesson.isDraft && <span className="text-[10px] font-medium text-muted-foreground border border-border rounded-full px-2 py-0.5">Draft</span>}
                                          {isEditing && <span className="text-[10px] font-medium text-primary">Editing</span>}
                                          <button
                                            onClick={(e) => { e.stopPropagation(); handleDeleteLesson(lesson.id); }}
                                            className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover/lesson:opacity-100">
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                        {isFileHover && (
                                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                            <span className="text-xs font-semibold text-primary flex items-center gap-1.5"><Upload className="w-3.5 h-3.5" />Drop to attach</span>
                                          </div>
                                        )}
                                      </div>

                                      {/* ── Lesson Editor (inline) ── */}
                                      <AnimatePresence>
                                        {isEditing && editingLesson && (
                                          <motion.div
                                            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                                            <LessonEditor
                                              lesson={editingLesson}
                                              onChange={setEditingLesson as any}
                                              onSave={handleSaveLesson}
                                              onCancel={() => setEditingLesson(null)}
                                              saving={lessonSaving}
                                              courseId={id}
                                            />
                                          </motion.div>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  );
                                })}

                                {/* Add Lesson inline */}
                                {addingLesson === section.id ? (
                                  <div className="flex items-center gap-2 pl-10 pr-4 py-3 border-t border-border/20 bg-muted/10">
                                    {/* Lesson type mini-picker */}
                                    <select
                                      value={newLessonType}
                                      onChange={(e) => setNewLessonType(e.target.value)}
                                      className="text-xs bg-card border border-border/60 rounded-md px-2 py-1.5 outline-none text-foreground shrink-0"
                                    >
                                      {LESSON_TYPES.map((t) => (
                                        <option key={t.value} value={t.value}>{t.emoji} {t.label}</option>
                                      ))}
                                    </select>
                                    <input
                                      autoFocus value={newLessonTitle}
                                      onChange={(e) => setNewLessonTitle(e.target.value)}
                                      onKeyDown={(e) => { if (e.key === "Enter") handleAddLesson(section.id); if (e.key === "Escape") { setAddingLesson(null); setNewLessonTitle(""); } }}
                                      placeholder="Lesson title…"
                                      className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                                    />
                                    <Button size="sm" onClick={() => handleAddLesson(section.id)} disabled={createLesson.isPending} className="shrink-0">
                                      {createLesson.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Add"}
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => { setAddingLesson(null); setNewLessonTitle(""); }} className="shrink-0">Cancel</Button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); setAddingLesson(section.id); setNewLessonTitle(""); }}
                                    className="w-full flex items-center gap-2 pl-10 pr-4 py-3 text-xs text-muted-foreground hover:text-primary hover:bg-muted/10 transition-colors border-t border-border/20">
                                    <Plus className="w-3.5 h-3.5" />Add Lesson
                                  </button>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                }

                {/* Add Section */}
                {addingSection ? (
                  <div className="flex items-center gap-2 p-4 rounded-xl border border-dashed border-primary/40 bg-primary/5">
                    <input autoFocus value={newSectionTitle}
                      onChange={(e) => setNewSectionTitle(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") handleAddSection(); if (e.key === "Escape") setAddingSection(false); }}
                      placeholder="Section title…"
                      className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    />
                    <Button size="sm" onClick={handleAddSection} disabled={createSection.isPending}>
                      {createSection.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Add"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAddingSection(false)}>Cancel</Button>
                  </div>
                ) : (
                  <button onClick={() => setAddingSection(true)}
                    className="w-full flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-border/60 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all">
                    <Plus className="w-4 h-4" />Add Section
                  </button>
                )}
              </div>
            )}

            {/* ─── Analytics Tab ─── */}
            {activeTab === "analytics" && (
              <div className="space-y-6">
                {analyticsLoading
                  ? <Skeleton className="h-64 w-full rounded-xl" />
                  : analytics && (
                    <Card>
                      <CardHeader><CardTitle className="text-base">Enrollment Over Time (Last 30 Days)</CardTitle></CardHeader>
                      <CardContent>
                        {analytics.enrollmentChart && analytics.enrollmentChart.length > 0 ? (
                          <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={analytics.enrollmentChart}>
                              <defs>
                                <linearGradient id="enrollGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="hsl(142 71% 45%)" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="hsl(142 71% 45%)" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 13% 18%)" />
                              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(220 9% 55%)" }} tickLine={false} axisLine={false} tickFormatter={(v) => v.slice(5)} />
                              <YAxis tick={{ fontSize: 11, fill: "hsl(220 9% 55%)" }} tickLine={false} axisLine={false} allowDecimals={false} />
                              <Tooltip contentStyle={{ backgroundColor: "hsl(220 13% 12%)", border: "1px solid hsl(220 13% 18%)", borderRadius: "8px", fontSize: "12px" }} />
                              <Area type="monotone" dataKey="sales" name="Enrollments" stroke="hsl(142 71% 45%)" fill="url(#enrollGrad)" strokeWidth={2} dot={false} />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No enrollment data yet</div>
                        )}
                      </CardContent>
                    </Card>
                  )
                }
                {analytics && (
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: "Total Enrollments", value: analytics.enrollments },
                      { label: "Active Students",   value: analytics.activeStudents },
                      { label: "Completion Rate",   value: `${analytics.completionRate.toFixed(0)}%` },
                    ].map((s) => (
                      <Card key={s.label}>
                        <CardContent className="p-4">
                          <p className="text-xs text-muted-foreground">{s.label}</p>
                          <p className="text-2xl font-bold mt-1">{s.value}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ─── Students Tab ─── */}
            {activeTab === "students" && (
              <div className="rounded-xl border border-border/60 overflow-hidden bg-card">
                <div className="grid grid-cols-[2fr_1fr_1fr] gap-4 px-5 py-3 text-xs font-semibold text-muted-foreground border-b border-border/60 bg-muted/20 uppercase tracking-wide">
                  <span>Student</span><span>Progress</span><span>Enrolled</span>
                </div>
                {enrollmentsLoading
                  ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 mx-4 my-2 rounded-lg" />)
                  : !enrollments?.length
                    ? <div className="py-16 text-center text-sm text-muted-foreground">No students enrolled yet</div>
                    : (enrollments as any[]).map((e) => (
                      <div key={e.id} className="grid grid-cols-[2fr_1fr_1fr] gap-4 px-5 py-4 border-b border-border/40 last:border-0 hover:bg-muted/20 transition-colors items-center">
                        <div>
                          <p className="text-sm font-medium">{e.studentName || e.studentEmail}</p>
                          <p className="text-xs text-muted-foreground">{e.studentEmail}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${e.progress}%` }} />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground w-9 text-right">{e.progress}%</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(e.createdAt).toLocaleDateString()}</span>
                      </div>
                    ))
                }
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}

/* ─────────────────────────────────────────── */
/*  Lesson Editor                              */
/* ─────────────────────────────────────────── */

function LessonEditor({
  lesson,
  onChange,
  onSave,
  onCancel,
  saving,
  courseId,
}: {
  lesson: LessonEdit;
  onChange: (l: LessonEdit) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  courseId: string;
}) {
  const up = <K extends keyof LessonEdit>(k: K, v: LessonEdit[K]) => onChange({ ...lesson, [k]: v });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [fileDropActive, setFileDropActive] = useState(false);

  const selectedType = LESSON_TYPES.find((t) => t.value === lesson.lessonType) ?? LESSON_TYPES[0];

  const handleDropZone = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setFileDropActive(false);
    const files = Array.from(e.dataTransfer.files);
    if (!files.length) return;
    const newFiles = files.map((f) => ({
      name: f.name,
      size: f.size > 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : `${(f.size / 1024).toFixed(0)} KB`,
    }));
    up("attachedFiles", [...(lesson.attachedFiles ?? []), ...newFiles]);
  }, [lesson, up]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const newFiles = files.map((f) => ({
      name: f.name,
      size: f.size > 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : `${(f.size / 1024).toFixed(0)} KB`,
    }));
    up("attachedFiles", [...(lesson.attachedFiles ?? []), ...newFiles]);
  };

  const addUrl = () => {
    if (!urlInput.trim()) return;
    const name = urlInput.split("/").pop() ?? urlInput;
    up("attachedFiles", [...(lesson.attachedFiles ?? []), { name, size: "—", url: urlInput.trim() }]);
    setUrlInput("");
  };

  return (
    <div className="border-t border-border/40 bg-card/80 px-5 py-5 space-y-5">
      {/* Lesson Type Selector */}
      <div>
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 block">Lesson Type</Label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {LESSON_TYPES.map((t) => {
            const TIcon = t.icon;
            const active = lesson.lessonType === t.value;
            return (
              <button
                key={t.value}
                onClick={() => up("lessonType", t.value)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-center transition-all ${
                  active ? "border-primary bg-primary/10" : "border-border/60 hover:border-primary/40 hover:bg-muted/30"
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${active ? t.color : "bg-muted border-border/40"}`}>
                  <TIcon className={`w-4 h-4 ${active ? "" : "text-muted-foreground"}`} />
                </div>
                <span className={`text-[11px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Title */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground">Title</Label>
        <Input value={lesson.title} onChange={(e) => up("title", e.target.value)} className="mt-1.5" placeholder="Lesson title" />
      </div>

      {/* Type-specific fields */}
      {(lesson.lessonType === "video" || lesson.lessonType === "live_session") && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs font-semibold text-muted-foreground">Video URL</Label>
            <Input value={lesson.videoUrl} onChange={(e) => up("videoUrl", e.target.value)}
              className="mt-1.5" placeholder="https://youtube.com/watch?v=…" />
          </div>
          <div>
            <Label className="text-xs font-semibold text-muted-foreground">Duration (minutes)</Label>
            <Input type="number" value={lesson.videoDuration} onChange={(e) => up("videoDuration", e.target.value)}
              className="mt-1.5" placeholder="15" />
          </div>
        </div>
      )}

      {(lesson.lessonType === "text" || lesson.lessonType === "pdf") && (
        <div>
          <Label className="text-xs font-semibold text-muted-foreground">Content</Label>
          <Textarea value={lesson.content} onChange={(e) => up("content", e.target.value)}
            className="mt-1.5 min-h-[120px] resize-none font-mono text-sm" placeholder="Lesson content or notes…" />
        </div>
      )}

      {lesson.lessonType === "audio" && (
        <div>
          <Label className="text-xs font-semibold text-muted-foreground">Audio URL</Label>
          <Input value={lesson.videoUrl} onChange={(e) => up("videoUrl", e.target.value)}
            className="mt-1.5" placeholder="https://…/audio.mp3" />
        </div>
      )}

      {/* Description */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground">Description (optional)</Label>
        <Textarea value={lesson.description} onChange={(e) => up("description", e.target.value)}
          className="mt-1.5 min-h-[72px] resize-none" placeholder="Brief description of this lesson…" />
      </div>

      {/* Toggles */}
      <div className="flex gap-4">
        <ToggleChip label="Free Preview" value={lesson.isFree} onChange={(v) => up("isFree", v)} />
        <ToggleChip label="Draft" value={lesson.isDraft} onChange={(v) => up("isDraft", v)} />
      </div>

      {/* File Drop Zone */}
      <div>
        <Label className="text-xs font-semibold text-muted-foreground mb-2 block">Attachments & Resources</Label>
        <div
          onDragOver={(e) => { e.preventDefault(); setFileDropActive(true); }}
          onDragLeave={() => setFileDropActive(false)}
          onDrop={handleDropZone}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
            fileDropActive ? "border-primary bg-primary/10" : "border-border/50 hover:border-primary/40 hover:bg-muted/20"
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className={`w-6 h-6 mx-auto mb-2 transition-colors ${fileDropActive ? "text-primary" : "text-muted-foreground"}`} />
          <p className="text-sm text-muted-foreground">
            {fileDropActive ? "Release to attach" : "Drop files here or click to browse"}
          </p>
          <p className="text-xs text-muted-foreground/60 mt-0.5">PDF, video, audio, zip, or any file type</p>
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFilePick} />
        </div>

        {/* URL attachment */}
        <div className="flex gap-2 mt-2">
          <div className="relative flex-1">
            <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input value={urlInput} onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") addUrl(); }}
              placeholder="Or paste a URL to attach…" className="pl-9 text-sm" />
          </div>
          <Button variant="outline" size="sm" onClick={addUrl} className="border-border/60">Attach</Button>
        </div>

        {/* Attached files list */}
        {(lesson.attachedFiles ?? []).length > 0 && (
          <div className="mt-3 space-y-1.5">
            {(lesson.attachedFiles ?? []).map((f, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30 border border-border/40">
                <File className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium flex-1 truncate">{f.name}</span>
                <span className="text-xs text-muted-foreground shrink-0">{f.size}</span>
                <button onClick={() => up("attachedFiles", (lesson.attachedFiles ?? []).filter((_, j) => j !== i))}
                  className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save / Cancel */}
      <div className="flex justify-end gap-2 pt-1 border-t border-border/40">
        <Button variant="outline" size="sm" onClick={onCancel} className="border-border/60">Cancel</Button>
        <Button size="sm" onClick={onSave} disabled={saving} className="gap-2 shadow-md shadow-primary/20">
          {saving ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Saving…</> : <><Save className="w-3.5 h-3.5" />Save Lesson</>}
        </Button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────── */
/*  Toggle Chip                                */
/* ─────────────────────────────────────────── */

function ToggleChip({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
        value ? "bg-primary/15 border-primary/30 text-primary" : "border-border/60 text-muted-foreground hover:border-primary/30"
      }`}
    >
      <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-all ${value ? "border-primary bg-primary" : "border-muted-foreground"}`}>
        {value && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
      </div>
      {label}
    </button>
  );
}
