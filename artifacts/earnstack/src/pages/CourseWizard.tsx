import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  useCreateCourse,
  useUpdateCourse,
  useGetCourse,
  useListCategories,
  getListCoursesQueryKey,
  getGetCourseDashboardStatsQueryKey,
  getGetCourseQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  GraduationCap, ArrowLeft, ArrowRight, CheckCircle2, X, Loader2,
  FileText, BookOpen, DollarSign, Globe, Package, Tag, Clock,
  Calendar, AlertCircle, BarChart2, Users,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";

/* ─────────────────────────────────────────── */
/*  Config                                     */
/* ─────────────────────────────────────────── */

const STEPS = [
  { id: 1, label: "Details",    icon: FileText     },
  { id: 2, label: "Curriculum", icon: BookOpen     },
  { id: 3, label: "Lessons",    icon: BookOpen     },
  { id: 4, label: "Quizzes",    icon: BarChart2    },
  { id: 5, label: "Pricing",    icon: DollarSign   },
  { id: 6, label: "Access",     icon: Users        },
  { id: 7, label: "Publish",    icon: CheckCircle2 },
];

const DIFFICULTIES = [
  { value: "beginner",     label: "Beginner",     desc: "No prior knowledge needed"              },
  { value: "intermediate", label: "Intermediate", desc: "Some experience required"               },
  { value: "advanced",     label: "Advanced",     desc: "Significant expertise expected"         },
];

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"];

type FormState = {
  title: string; subtitle: string; description: string; categoryId: string;
  tags: string; difficulty: string; estimatedDuration: string;
  thumbnailUrl: string; trailerUrl: string; status: string;
  visibility: string; pricingType: string; price: string; currency: string;
  scheduledAt: string;
};

const DEFAULT_FORM: FormState = {
  title: "", subtitle: "", description: "", categoryId: "", tags: "",
  difficulty: "beginner", estimatedDuration: "", thumbnailUrl: "",
  trailerUrl: "", status: "draft", visibility: "public",
  pricingType: "free", price: "", currency: "USD", scheduledAt: "",
};

/* ─────────────────────────────────────────── */
/*  EditCoursePage — standalone wrapper        */
/* ─────────────────────────────────────────── */

export function EditCoursePage({ id }: { id: string }) {
  const { data: course, isLoading, error } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: getGetCourseQueryKey(id) },
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-5xl mx-auto space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  if (error || !course) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center gap-4 py-20">
          <AlertCircle className="w-12 h-12 text-destructive" />
          <h2 className="text-xl font-semibold">Course not found</h2>
        </div>
      </AppLayout>
    );
  }

  const preFilledForm: FormState = {
    title:            course.title ?? "",
    subtitle:         course.subtitle ?? "",
    description:      course.description ?? "",
    categoryId:       course.categoryId ?? "",
    tags:             (course.tags ?? []).join(", "),
    difficulty:       course.difficulty ?? "beginner",
    estimatedDuration:course.estimatedDuration != null ? String(course.estimatedDuration) : "",
    thumbnailUrl:     course.thumbnailUrl ?? "",
    trailerUrl:       course.trailerUrl ?? "",
    status:           course.status ?? "draft",
    visibility:       course.visibility ?? "public",
    pricingType:      course.pricingType ?? "free",
    price:            course.price != null ? String(course.price) : "",
    currency:         course.currency ?? "USD",
    scheduledAt:      course.scheduledAt ?? "",
  };

  return (
    <AppLayout>
      <CourseWizard courseId={id} initialData={preFilledForm} />
    </AppLayout>
  );
}

/* ─────────────────────────────────────────── */
/*  CourseWizard — embeddable                  */
/* ─────────────────────────────────────────── */

export function CourseWizard({
  courseId,
  initialData,
  onCancel,
}: {
  courseId?: string;
  initialData?: Partial<FormState>;
  onCancel?: () => void;
} = {}) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [step, setStep]   = useState(1);
  const [form, setForm]   = useState<FormState>({ ...DEFAULT_FORM, ...initialData });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEdit = !!courseId;

  useEffect(() => {
    if (initialData) setForm({ ...DEFAULT_FORM, ...initialData });
  }, [JSON.stringify(initialData)]);

  const { data: categories } = useListCategories();
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();

  const update = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    if (step === 1 && !form.title.trim()) {
      setErrors({ title: "Course title is required" }); return false;
    }
    return true;
  };

  const next = () => { if (validate()) setStep((s) => Math.min(s + 1, STEPS.length)); };
  const back = () => setStep((s) => Math.max(s - 1, 1));

  const buildPayload = (status: string) => ({
    title:            form.title,
    subtitle:         form.subtitle       || undefined,
    description:      form.description    || undefined,
    categoryId:       form.categoryId     || undefined,
    tags:             form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    difficulty:       (form.difficulty    || "beginner") as any,
    estimatedDuration:form.estimatedDuration ? parseInt(form.estimatedDuration) : undefined,
    thumbnailUrl:     form.thumbnailUrl   || undefined,
    trailerUrl:       form.trailerUrl     || undefined,
    pricingType:      (form.pricingType   || "free") as any,
    price:            form.price          ? parseFloat(form.price) : undefined,
    currency:         form.currency,
    visibility:       (form.visibility    || "public") as any,
    status:           status as any,
    scheduledAt:      form.scheduledAt    || undefined,
  });

  const handleSubmit = (status: string) => {
    const payload = buildPayload(status);
    if (isEdit && courseId) {
      updateCourse.mutate({ id: courseId, data: payload }, {
        onSuccess: (c) => {
          queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetCourseDashboardStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetCourseQueryKey(courseId) });
          setLocation(`/courses/${c.id}`);
        },
      });
    } else {
      createCourse.mutate({ data: payload }, {
        onSuccess: (c) => {
          queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetCourseDashboardStatsQueryKey() });
          setLocation(`/courses/${c.id}`);
        },
      });
    }
  };

  const isPending = createCourse.isPending || updateCourse.isPending;
  const progress  = Math.round(((step - 1) / (STEPS.length - 1)) * 100);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{isEdit ? "Edit Course" : "Create Course"}</h1>
              <p className="text-sm text-muted-foreground">Step {step} of {STEPS.length} — {STEPS[step - 1].label}</p>
            </div>
          </div>
          {onCancel && (
            <button onClick={onCancel}
              className="w-9 h-9 rounded-xl border border-border/60 bg-card flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              title="Cancel">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="mt-4 h-1.5 rounded-full bg-muted overflow-hidden">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70"
            initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.4, ease: "easeOut" }} />
        </div>
      </motion.div>

      <div className="flex gap-6">
        {/* Step Sidebar */}
        <div className="hidden md:flex flex-col w-48 shrink-0">
          <div className="relative">
            <div className="absolute left-[18px] top-6 bottom-6 w-px bg-border" />
            <div className="space-y-1">
              {STEPS.map((s) => {
                const done   = step > s.id;
                const active = step === s.id;
                return (
                  <button key={s.id} onClick={() => { if (done) setStep(s.id); }}
                    className={`relative flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left z-10 ${
                      active ? "bg-primary/15 text-primary" : done ? "text-foreground hover:bg-muted cursor-pointer" : "text-muted-foreground cursor-default"
                    }`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 z-10 border-2 transition-all ${
                      done ? "bg-primary border-primary" : active ? "bg-primary/20 border-primary" : "bg-background border-border"
                    }`}>
                      {done
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />
                        : <span className={`text-[10px] font-bold ${active ? "text-primary" : "text-muted-foreground"}`}>{s.id}</span>
                      }
                    </div>
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className="flex-1 min-w-0">
          <div className="flex gap-1 mb-4 md:hidden">
            {STEPS.map((s) => (
              <div key={s.id} className={`h-1 flex-1 rounded-full ${step >= s.id ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={step}
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}>
              <Card className="border-border/60 shadow-lg shadow-black/20">
                <div className="h-1 rounded-t-xl bg-gradient-to-r from-primary/60 via-primary to-primary/60" />
                <CardContent className="p-7">
                  {step === 1 && <Step1 form={form} update={update} errors={errors} categories={categories ?? []} />}
                  {step === 2 && <Step2 form={form} update={update} />}
                  {step === 3 && <Step3 />}
                  {step === 4 && <Step4 />}
                  {step === 5 && <Step5 form={form} update={update} />}
                  {step === 6 && <Step6 form={form} update={update} />}
                  {step === 7 && <Step7 form={form} update={update} />}
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>

          {/* Nav Buttons */}
          <div className="flex justify-between mt-5">
            {step > 1 ? (
              <Button variant="outline" onClick={back} className="gap-2 border-border/60">
                <ArrowLeft className="w-4 h-4" />Back
              </Button>
            ) : <div />}

            {step < STEPS.length ? (
              <Button onClick={next} className="gap-2 shadow-md shadow-primary/20">
                Next<ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => handleSubmit("draft")} disabled={isPending} className="border-border/60">
                  {isPending ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" />Saving…</> : "Save Draft"}
                </Button>
                <Button onClick={() => handleSubmit("published")} disabled={isPending} className="gap-2 shadow-md shadow-primary/20">
                  {isPending ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</> : isEdit ? "Save Changes" : "Publish Now"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────── */
/*  Step Components                            */
/* ─────────────────────────────────────────── */

function SH({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold">{title}</h2>
      {desc && <p className="text-sm text-muted-foreground mt-0.5">{desc}</p>}
    </div>
  );
}

function Step1({ form, update, errors, categories }: { form: FormState; update: (f: keyof FormState, v: string) => void; errors: Record<string, string>; categories: any[] }) {
  return (
    <div className="space-y-5">
      <SH title="Course Details" desc="Tell students what they'll learn." />
      <div>
        <Label className="text-sm font-medium">Course Title *</Label>
        <Input placeholder="e.g. The Complete React Developer Course" value={form.title}
          onChange={(e) => update("title", e.target.value)} className="mt-1.5" />
        {errors.title && <p className="text-xs text-destructive mt-1">{errors.title}</p>}
      </div>
      <div>
        <Label className="text-sm font-medium">Subtitle</Label>
        <Input placeholder="A compelling short description" value={form.subtitle}
          onChange={(e) => update("subtitle", e.target.value)} className="mt-1.5" />
      </div>
      <div>
        <Label className="text-sm font-medium">Description</Label>
        <Textarea placeholder="Describe what students will learn, who this course is for, and what they'll achieve…"
          value={form.description} onChange={(e) => update("description", e.target.value)}
          className="mt-1.5 min-h-32 resize-none" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium">Category</Label>
          <Select value={form.categoryId || ""} onValueChange={(v) => update("categoryId", v)}>
            <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select category" /></SelectTrigger>
            <SelectContent>
              {(categories as any[]).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-sm font-medium">Tags</Label>
          <div className="relative mt-1.5">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="react, javascript…" value={form.tags} onChange={(e) => update("tags", e.target.value)} className="pl-9" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium">Difficulty Level</Label>
          <div className="flex flex-col gap-2 mt-2">
            {DIFFICULTIES.map((d) => (
              <button key={d.value} onClick={() => update("difficulty", d.value)}
                className={`flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all ${form.difficulty === d.value ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}>
                <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${form.difficulty === d.value ? "border-primary" : "border-muted-foreground"}`}>
                  {form.difficulty === d.value && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                </div>
                <div>
                  <p className={`text-sm font-semibold ${form.difficulty === d.value ? "text-primary" : ""}`}>{d.label}</p>
                  <p className="text-xs text-muted-foreground">{d.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium">Estimated Duration (hours)</Label>
            <div className="relative mt-1.5">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input type="number" placeholder="10" value={form.estimatedDuration}
                onChange={(e) => update("estimatedDuration", e.target.value)} className="pl-9" />
            </div>
          </div>
          <div>
            <Label className="text-sm font-medium">Thumbnail URL</Label>
            <Input placeholder="https://…" value={form.thumbnailUrl} onChange={(e) => update("thumbnailUrl", e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label className="text-sm font-medium">Trailer Video URL</Label>
            <Input placeholder="YouTube or Vimeo URL" value={form.trailerUrl} onChange={(e) => update("trailerUrl", e.target.value)} className="mt-1.5" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Step2({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <div className="space-y-5">
      <SH title="Curriculum Structure" desc="Plan your sections and lessons. You can add the actual content after publishing." />
      <div className="rounded-xl border border-dashed border-border/60 bg-muted/20 p-8 text-center">
        <BookOpen className="w-10 h-10 text-primary/40 mx-auto mb-3" />
        <p className="font-semibold text-sm">Curriculum builder is available after creating the course</p>
        <p className="text-xs text-muted-foreground mt-1.5 max-w-sm mx-auto">Once your course is saved, head to the course detail page to add sections and lessons with a full drag-and-drop editor.</p>
      </div>
    </div>
  );
}

function Step3() {
  return (
    <div className="space-y-5">
      <SH title="Lesson Content" desc="Configure the types of lessons available in your course." />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { icon: "🎥", label: "Video Lessons",    desc: "Upload videos or embed YouTube/Vimeo" },
          { icon: "📝", label: "Text Lessons",     desc: "Rich text content with formatting"    },
          { icon: "📄", label: "PDF Resources",    desc: "Downloadable PDF documents"           },
          { icon: "🎧", label: "Audio Lessons",    desc: "Podcast-style audio content"          },
          { icon: "📡", label: "Live Sessions",    desc: "Schedule live teaching sessions"      },
          { icon: "📦", label: "Downloads",        desc: "Attachments and resource files"       },
        ].map((t) => (
          <div key={t.label} className="p-4 rounded-xl border border-border/60 bg-muted/20 hover:border-primary/30 transition-colors">
            <span className="text-2xl mb-2 block">{t.icon}</span>
            <p className="text-sm font-semibold">{t.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{t.desc}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-center">All lesson types are supported. Add individual lessons in the curriculum builder after creation.</p>
    </div>
  );
}

function Step4() {
  return (
    <div className="space-y-5">
      <SH title="Quizzes & Assessments" desc="Engage students with knowledge checks." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icon: "☑️", label: "Multiple Choice", desc: "Select one or more correct answers" },
          { icon: "✅", label: "True / False",    desc: "Simple binary questions"            },
          { icon: "✏️", label: "Short Answer",    desc: "Open-ended text responses"          },
        ].map((t) => (
          <div key={t.label} className="p-4 rounded-xl border border-border/60 bg-muted/20">
            <span className="text-2xl mb-2 block">{t.icon}</span>
            <p className="text-sm font-semibold">{t.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>
          </div>
        ))}
      </div>
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-sm text-muted-foreground">
        ✨ Quiz builder available in course detail after creation — configure passing scores, time limits, and retakes.
      </div>
    </div>
  );
}

function Step5({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <div className="space-y-5">
      <SH title="Pricing" desc="Choose how much to charge for access." />
      <div className="flex flex-wrap gap-2">
        {[
          { v: "free",         l: "Free"         },
          { v: "paid",         l: "Paid"         },
          { v: "subscription", l: "Subscription" },
          { v: "payment_plan", l: "Payment Plan" },
        ].map((p) => (
          <button key={p.v} onClick={() => update("pricingType", p.v)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all ${form.pricingType === p.v ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40"}`}>
            {p.l}
          </button>
        ))}
      </div>
      {form.pricingType !== "free" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-medium">Price *</Label>
            <div className="relative mt-1.5">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type="number" placeholder="49.00" value={form.price}
                onChange={(e) => update("price", e.target.value)} className="pl-9" />
            </div>
          </div>
          <div>
            <Label className="text-sm font-medium">Currency</Label>
            <Select value={form.currency} onValueChange={(v) => update("currency", v)}>
              <SelectTrigger className="mt-1.5 w-32"><SelectValue /></SelectTrigger>
              <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}

function Step6({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <div className="space-y-5">
      <SH title="Access & Visibility" desc="Control who can see and enroll in your course." />
      <div>
        <Label className="text-sm font-medium mb-2 block">Visibility</Label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { v: "public",   l: "Public",   d: "Anyone can find and enroll",    icon: Globe   },
            { v: "unlisted", l: "Unlisted", d: "Only those with the link",       icon: "👁️"   },
            { v: "private",  l: "Private",  d: "Only manually invited students", icon: "🔒"   },
          ].map((vis) => (
            <button key={vis.v} onClick={() => update("visibility", vis.v)}
              className={`flex flex-col items-start gap-2 p-4 rounded-xl border-2 text-left transition-all ${form.visibility === vis.v ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}>
              <span className="text-xl">{typeof vis.icon === "string" ? vis.icon : "🌐"}</span>
              <div>
                <p className={`text-sm font-semibold ${form.visibility === vis.v ? "text-primary" : ""}`}>{vis.l}</p>
                <p className="text-xs text-muted-foreground leading-snug mt-0.5">{vis.d}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Step7({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <div className="space-y-5">
      <SH title="Review & Publish" desc="Final check before your course goes live." />
      <div className="space-y-3">
        {[
          { v: "draft",     l: "Save as Draft",  d: "Hidden — finish it later"                  },
          { v: "published", l: "Publish Now",    d: "Immediately visible and enrollable"         },
          { v: "scheduled", l: "Schedule",       d: "Set a date to automatically go live"        },
        ].map((s) => (
          <button key={s.v} onClick={() => update("status", s.v)}
            className={`w-full flex items-start gap-4 p-4 rounded-xl border-2 text-left transition-all ${form.status === s.v ? "border-primary bg-primary/10" : "border-border hover:border-primary/30"}`}>
            <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${form.status === s.v ? "border-primary bg-primary" : "border-muted-foreground"}`}>
              {form.status === s.v && <div className="w-2 h-2 rounded-full bg-white" />}
            </div>
            <div>
              <p className={`text-sm font-semibold ${form.status === s.v ? "text-primary" : ""}`}>{s.l}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.d}</p>
            </div>
          </button>
        ))}
      </div>
      {form.status === "scheduled" && (
        <div>
          <Label className="flex items-center gap-2 text-sm font-medium"><Calendar className="w-4 h-4" />Schedule Date & Time</Label>
          <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => update("scheduledAt", e.target.value)} className="mt-1.5" />
        </div>
      )}
      {/* Summary */}
      <div className="rounded-xl border border-border bg-muted/20 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-muted/30 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Summary</div>
        <div className="px-4 py-2 divide-y divide-border/50">
          {[
            ["Title",      form.title      || "—"],
            ["Difficulty", form.difficulty || "—"],
            ["Pricing",    form.pricingType === "free" ? "Free" : form.price ? `$${form.price} ${form.currency}` : "Not set"],
            ["Visibility", form.visibility || "—"],
          ].map(([l, v]) => (
            <div key={l} className="flex justify-between items-center py-2.5">
              <span className="text-sm text-muted-foreground">{l}</span>
              <span className="text-sm font-medium capitalize">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
