import { useState } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useGetCourseDashboardStats,
  useListCourses,
  useDeleteCourse,
  getListCoursesQueryKey,
  getGetCourseDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  GraduationCap, Users, TrendingUp, BookOpen, Plus, Search,
  LayoutGrid, List, MoreVertical, Eye, Pencil, Trash2,
  BarChart2, Clock, Star, Zap, Globe, Lock, EyeOff,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CourseWizard } from "@/pages/CourseWizard";

/* ─────────────────────────────────────────── */
/*  Config                                     */
/* ─────────────────────────────────────────── */

const DIFFICULTY_META: Record<string, { label: string; color: string; bg: string }> = {
  beginner:     { label: "Beginner",     color: "text-emerald-400", bg: "bg-emerald-500/15 border-emerald-500/20" },
  intermediate: { label: "Intermediate", color: "text-amber-400",   bg: "bg-amber-500/15 border-amber-500/20"   },
  advanced:     { label: "Advanced",     color: "text-rose-400",    bg: "bg-rose-500/15 border-rose-500/20"     },
};

const STATUS_CONFIG: Record<string, { dot: string; text: string; label: string }> = {
  published: { dot: "bg-primary",          text: "text-primary",          label: "Published" },
  draft:     { dot: "bg-muted-foreground", text: "text-muted-foreground", label: "Draft"     },
  scheduled: { dot: "bg-accent",           text: "text-accent",           label: "Scheduled" },
};

const VISIBILITY_ICONS: Record<string, any> = {
  public:   Globe,
  unlisted: EyeOff,
  private:  Lock,
};

/* ─────────────────────────────────────────── */
/*  CourseDashboard                            */
/* ─────────────────────────────────────────── */

export function CourseDashboard() {
  const queryClient = useQueryClient();
  const [search, setSearch]     = useState("");
  const [status, setStatus]     = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showCreate, setShowCreate] = useState(false);

  const { data: stats, isLoading: statsLoading } = useGetCourseDashboardStats();
  const { data: coursesData, isLoading: coursesLoading } = useListCourses({
    status: status === "all" ? undefined : (status as any),
    search: search || undefined,
    limit: 50,
  });

  const deleteCourse = useDeleteCourse();

  const handleDelete = (id: string) => {
    if (!confirm("Delete this course? This cannot be undone.")) return;
    deleteCourse.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCourseDashboardStatsQueryKey() });
      },
    });
  };

  const courses = coursesData?.courses ?? [];

  return (
    <AppLayout>
      <div className="flex flex-col gap-8">

        {/* ── Hero Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-border/60 bg-card p-7"
        >
          <div className="pointer-events-none absolute -top-12 -right-12 w-52 h-52 rounded-full bg-primary/8 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-8 left-1/3 w-40 h-40 rounded-full bg-accent/6 blur-2xl" />
          <div className="relative flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="w-9 h-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-primary" />
                </div>
                <h1 className="text-3xl font-bold tracking-tight">Courses</h1>
              </div>
              <p className="text-muted-foreground text-sm">Build and manage your online courses.</p>
            </div>
            {!showCreate && (
              <Button onClick={() => setShowCreate(true)} className="gap-2 shadow-lg shadow-primary/25">
                <Plus className="w-4 h-4" />Create Course
              </Button>
            )}
          </div>
        </motion.div>

        {showCreate ? (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <CourseWizard onCancel={() => setShowCreate(false)} />
          </motion.div>
        ) : (
          <>
            {/* ── Stats ── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { idx: 0, title: "Total Courses",  value: stats?.totalCourses    ?? 0, icon: BookOpen,    accent: false },
                { idx: 1, title: "Published",       value: stats?.publishedCourses ?? 0, icon: Zap,        accent: true  },
                { idx: 2, title: "Drafts",          value: stats?.draftCourses    ?? 0, icon: Star,        accent: false },
                { idx: 3, title: "Total Students",  value: stats?.totalStudents   ?? 0, icon: Users,       accent: false },
                { idx: 4, title: "Completion Rate", value: `${(stats?.completionRate ?? 0).toFixed(0)}%`, icon: TrendingUp, accent: false, str: true },
                { idx: 5, title: "Revenue",         value: `$${(stats?.totalRevenue ?? 0).toLocaleString()}`, icon: BarChart2, accent: true, str: true },
              ].map((s) => (
                <motion.div key={s.title}
                  initial={{ opacity: 0, y: 16, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: s.idx * 0.06, duration: 0.35 }}
                  whileHover={{ y: -2 }}
                  className="relative rounded-2xl border border-border/60 bg-card overflow-hidden group col-span-1"
                >
                  {s.accent && <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />}
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{s.title}</span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${s.accent ? "bg-primary/15 border border-primary/20" : "bg-muted"}`}>
                        <s.icon className={`w-3.5 h-3.5 ${s.accent ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                    </div>
                    {statsLoading
                      ? <Skeleton className="h-7 w-16" />
                      : <span className={`text-2xl font-bold tabular-nums ${s.accent ? "text-primary" : ""}`}>
                          {s.str ? s.value : Number(s.value).toLocaleString()}
                        </span>
                    }
                  </div>
                </motion.div>
              ))}
            </div>

            {/* ── Toolbar ── */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search courses…" className="pl-9 bg-card border-border/60"
                  value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-38 bg-card border-border/60">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-1 border border-border/60 rounded-md p-1 bg-card">
                {(["grid","list"] as const).map((m) => (
                  <button key={m} onClick={() => setViewMode(m)}
                    className={`p-1.5 rounded transition-colors ${viewMode === m ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                    {m === "grid" ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Courses ── */}
            {coursesLoading ? (
              <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" : "flex flex-col gap-3"}>
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
              </div>
            ) : courses.length === 0 ? (
              <EmptyCourses onCreate={() => setShowCreate(true)} />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {courses.map((c, i) => (
                    <motion.div key={c.id}
                      initial={{ opacity: 0, y: 14, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: i * 0.05, duration: 0.3 }} layout>
                      <CourseCard course={c} onDelete={handleDelete} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="rounded-xl border border-border/60 overflow-hidden bg-card">
                <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 text-xs font-semibold text-muted-foreground border-b border-border/60 bg-muted/20 uppercase tracking-wide">
                  <span>Course</span><span>Status</span><span>Level</span><span>Students</span><span />
                </div>
                <AnimatePresence>
                  {courses.map((c, i) => (
                    <motion.div key={c.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }} layout>
                      <CourseRow course={c} onDelete={handleDelete} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

/* ─────────────────────────────────────────── */
/*  Course Card                                */
/* ─────────────────────────────────────────── */

function CourseCard({ course, onDelete }: { course: any; onDelete: (id: string) => void }) {
  const diff   = DIFFICULTY_META[course.difficulty] ?? DIFFICULTY_META.beginner;
  const status = STATUS_CONFIG[course.status]       ?? STATUS_CONFIG.draft;
  const VisibilityIcon = VISIBILITY_ICONS[course.visibility] ?? Globe;

  return (
    <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.15 }}
      className="rounded-2xl border border-border/60 bg-card hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all overflow-hidden group">

      {/* Thumbnail / Placeholder */}
      <div className="h-36 bg-gradient-to-br from-primary/15 via-primary/5 to-accent/10 relative overflow-hidden flex items-center justify-center">
        {course.thumbnailUrl
          ? <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
          : <GraduationCap className="w-14 h-14 text-primary/30" />
        }
        <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <CourseActions course={course} onDelete={onDelete} />
        </div>
        <div className="absolute bottom-3 left-3">
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${diff.bg} ${diff.color}`}>
            {diff.label}
          </span>
        </div>
      </div>

      <div className="p-4">
        <Link href={`/courses/${course.id}`}>
          <p className="font-semibold text-sm leading-snug hover:text-primary transition-colors cursor-pointer line-clamp-2 mb-1">
            {course.title}
          </p>
        </Link>
        {course.subtitle && (
          <p className="text-xs text-muted-foreground line-clamp-1 mb-3">{course.subtitle}</p>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border/40">
          <div className="flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            <span className={`text-xs font-medium ${status.text}`}>{status.label}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Users className="w-3 h-3" />{course.totalEnrollments}</span>
            {course.estimatedDuration && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.estimatedDuration}h</span>}
            <VisibilityIcon className="w-3 h-3" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────── */
/*  Course Row                                 */
/* ─────────────────────────────────────────── */

function CourseRow({ course, onDelete }: { course: any; onDelete: (id: string) => void }) {
  const diff   = DIFFICULTY_META[course.difficulty] ?? DIFFICULTY_META.beginner;
  const status = STATUS_CONFIG[course.status]       ?? STATUS_CONFIG.draft;

  return (
    <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-4 border-b border-border/40 last:border-0 hover:bg-muted/20 transition-colors items-center group">
      <div className="min-w-0">
        <Link href={`/courses/${course.id}`}>
          <p className="text-sm font-medium truncate hover:text-primary cursor-pointer transition-colors">{course.title}</p>
        </Link>
        {course.subtitle && <p className="text-xs text-muted-foreground truncate mt-0.5">{course.subtitle}</p>}
      </div>
      <div className="flex items-center gap-1.5">
        <div className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
        <span className={`text-xs font-medium ${status.text}`}>{status.label}</span>
      </div>
      <span className={`text-xs px-2 py-0.5 rounded-full border w-fit ${diff.bg} ${diff.color}`}>{diff.label}</span>
      <span className="text-sm font-medium flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-muted-foreground" />{course.totalEnrollments}</span>
      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
        <CourseActions course={course} onDelete={onDelete} />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────── */
/*  Course Actions                             */
/* ─────────────────────────────────────────── */

function CourseActions({ course, onDelete }: { course: any; onDelete: (id: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="w-7 h-7 bg-card/80 backdrop-blur-sm border border-border/60">
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem asChild>
          <Link href={`/courses/${course.id}`} className="cursor-pointer"><Eye className="w-4 h-4 mr-2" />View</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/courses/${course.id}/edit`} className="cursor-pointer"><Pencil className="w-4 h-4 mr-2" />Edit</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDelete(course.id)} className="text-destructive focus:text-destructive">
          <Trash2 className="w-4 h-4 mr-2" />Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─────────────────────────────────────────── */
/*  Empty State                                */
/* ─────────────────────────────────────────── */

function EmptyCourses({ onCreate }: { onCreate: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      className="rounded-2xl border border-dashed border-border/60 p-16 flex flex-col items-center gap-5 text-center bg-card/40">
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center">
        <GraduationCap className="w-9 h-9 text-primary" />
      </motion.div>
      <div>
        <h3 className="font-bold text-xl">No courses yet</h3>
        <p className="text-muted-foreground text-sm mt-1.5 max-w-xs">Create your first course and start teaching your audience.</p>
      </div>
      <Button onClick={onCreate} className="gap-2 shadow-lg shadow-primary/25 mt-1">
        <Plus className="w-4 h-4" />Create Your First Course
      </Button>
    </motion.div>
  );
}
