import { useState, useRef, useCallback, useEffect } from "react";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useCreateProduct,
  useUpdateProduct,
  useGetProduct,
  useListCategories,
  useUploadProductFile,
  getListProductsQueryKey,
  getGetProductDashboardStatsQueryKey,
  getGetProductQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BookOpen, FileText, Layout, Download, Video, Music, Users, Code,
  Sparkles, Package, Box, HelpCircle, CheckCircle2, Circle,
  ArrowLeft, ArrowRight, Tag, Globe, Calendar, DollarSign,
  X, File, ImageIcon, FileVideo, FileAudio, FileArchive, Loader2,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* ─────────────────────────────────────────── */
/*  Constants                                  */
/* ─────────────────────────────────────────── */

const STEPS = [
  { id: 1, label: "Basic Info",    icon: FileText    },
  { id: 2, label: "Product Type",  icon: Box         },
  { id: 3, label: "Files",         icon: Download    },
  { id: 4, label: "Pricing",       icon: DollarSign  },
  { id: 5, label: "Delivery",      icon: Package     },
  { id: 6, label: "SEO",           icon: Globe       },
  { id: 7, label: "Publish",       icon: CheckCircle2},
];

const PRODUCT_TYPES = [
  { value: "ebook",               label: "Ebook",              icon: BookOpen,   desc: "Digital book or guide"       },
  { value: "pdf",                 label: "PDF",                icon: FileText,   desc: "PDF document or report"      },
  { value: "template",            label: "Template",           icon: Layout,     desc: "Design or document template" },
  { value: "digital_download",    label: "Digital Download",   icon: Download,   desc: "Any downloadable file"       },
  { value: "video_course",        label: "Video Course",       icon: Video,      desc: "Video lessons or tutorials"  },
  { value: "audio_product",       label: "Audio Product",      icon: Music,      desc: "Music, podcast, or audio"    },
  { value: "membership_resource", label: "Membership",         icon: Users,      desc: "Exclusive member content"    },
  { value: "software",            label: "Software",           icon: Code,       desc: "App, plugin, or script"      },
  { value: "ai_prompt_pack",      label: "AI Prompt Pack",     icon: Sparkles,   desc: "AI prompts collection"       },
  { value: "bundle",              label: "Bundle",             icon: Package,    desc: "Multiple items together"     },
  { value: "other",               label: "Other",              icon: HelpCircle, desc: "Something else"              },
];

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"];

const step1Schema = z.object({
  name: z.string().min(1, "Name is required"),
});

/* ─────────────────────────────────────────── */
/*  Types                                      */
/* ─────────────────────────────────────────── */

type FormState = {
  name: string; subtitle: string; description: string; categoryId: string;
  tags: string; productType: string; pricingType: string; price: string;
  compareAtPrice: string; currency: string; deliveryType: string;
  downloadLimit: string; expirationDays: string; seoTitle: string;
  seoDescription: string; seoKeywords: string; slug: string;
  status: string; visibility: string; scheduledAt: string;
};

interface PendingFile {
  id: string; file: File; name: string; size: number; type: string;
}

const DEFAULT_FORM: FormState = {
  name: "", subtitle: "", description: "", categoryId: "", tags: "",
  productType: "", pricingType: "one_time", price: "", compareAtPrice: "",
  currency: "USD", deliveryType: "instant_download", downloadLimit: "",
  expirationDays: "", seoTitle: "", seoDescription: "", seoKeywords: "",
  slug: "", status: "draft", visibility: "public", scheduledAt: "",
};

/* ─────────────────────────────────────────── */
/*  Helpers                                    */
/* ─────────────────────────────────────────── */

function slugify(t: string) {
  return t.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").trim();
}

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return ImageIcon;
  if (type.startsWith("video/")) return FileVideo;
  if (type.startsWith("audio/")) return FileAudio;
  if (type.includes("zip") || type.includes("archive")) return FileArchive;
  if (type.includes("pdf")) return FileText;
  return File;
}

/* ─────────────────────────────────────────── */
/*  EditProductPage — fetches & pre-fills form */
/* ─────────────────────────────────────────── */

export function EditProductPage({ id }: { id: string }) {
  const { data: product, isLoading, error } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-5xl mx-auto flex flex-col gap-6">
          <Skeleton className="h-10 w-48" />
          <div className="flex gap-6">
            <div className="hidden md:flex flex-col gap-2 w-44">
              {[...Array(7)].map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}
            </div>
            <Skeleton className="flex-1 h-96 rounded-xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !product) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center gap-4 py-20">
          <AlertCircle className="w-12 h-12 text-destructive" />
          <h2 className="text-xl font-semibold">Product not found</h2>
        </div>
      </AppLayout>
    );
  }

  const preFilledForm: FormState = {
    name:            product.name ?? "",
    subtitle:        product.subtitle ?? "",
    description:     product.description ?? "",
    categoryId:      product.categoryId ?? "",
    tags:            (product.tags ?? []).join(", "),
    productType:     product.productType ?? "",
    pricingType:     product.pricingType ?? "one_time",
    price:           product.price != null ? String(product.price) : "",
    compareAtPrice:  product.compareAtPrice != null ? String(product.compareAtPrice) : "",
    currency:        product.currency ?? "USD",
    deliveryType:    product.deliveryType ?? "instant_download",
    downloadLimit:   product.downloadLimit != null ? String(product.downloadLimit) : "",
    expirationDays:  product.expirationDays != null ? String(product.expirationDays) : "",
    seoTitle:        product.seoTitle ?? "",
    seoDescription:  product.seoDescription ?? "",
    seoKeywords:     product.seoKeywords ?? "",
    slug:            product.slug ?? "",
    status:          product.status ?? "draft",
    visibility:      product.visibility ?? "public",
    scheduledAt:     product.scheduledAt ?? "",
  };

  return (
    <AppLayout>
      <CreateProductForm productId={id} initialData={preFilledForm} />
    </AppLayout>
  );
}

/* ─────────────────────────────────────────── */
/*  CreateProduct — standalone page (new)      */
/* ─────────────────────────────────────────── */

export function CreateProduct({ initialData }: { initialData?: Partial<FormState> & { id?: string } } = {}) {
  return (
    <AppLayout>
      <CreateProductForm initialData={initialData} />
    </AppLayout>
  );
}

/* ─────────────────────────────────────────── */
/*  CreateProductForm — embeddable core        */
/* ─────────────────────────────────────────── */

export function CreateProductForm({
  productId,
  initialData,
  onCancel,
}: {
  productId?: string;
  initialData?: Partial<FormState>;
  onCancel?: () => void;
} = {}) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>({ ...DEFAULT_FORM, ...initialData });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const isEdit = !!productId;

  /* Re-initialise if initialData changes (e.g. after edit fetch resolves) */
  useEffect(() => {
    if (initialData) setForm({ ...DEFAULT_FORM, ...initialData });
  }, [JSON.stringify(initialData)]);

  const { data: categories } = useListCategories();
  const createProduct   = useCreateProduct();
  const updateProduct   = useUpdateProduct();
  const uploadFile      = useUploadProductFile();

  const update = (field: keyof FormState, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !prev.slug) next.slug = slugify(value);
      return next;
    });
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const addFiles = useCallback((files: FileList | File[]) => {
    setPendingFiles((prev) => [
      ...prev,
      ...Array.from(files).map((f) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file: f, name: f.name, size: f.size, type: f.type,
      })),
    ]);
  }, []);

  const removeFile = (id: string) => setPendingFiles((prev) => prev.filter((f) => f.id !== id));

  const validateStep = () => {
    if (step === 1) {
      const r = step1Schema.safeParse(form);
      if (!r.success) {
        const errs: Record<string, string> = {};
        r.error.issues.forEach((i) => { errs[String(i.path[0])] = i.message; });
        setErrors(errs);
        return false;
      }
    }
    if (step === 2 && !form.productType) {
      setErrors({ productType: "Please select a product type" });
      return false;
    }
    return true;
  };

  const next = () => { if (validateStep()) setStep((s) => Math.min(s + 1, 7)); };
  const back = () => setStep((s) => Math.max(s - 1, 1));

  const buildPayload = (status: string) => ({
    name:            form.name,
    subtitle:        form.subtitle || undefined,
    description:     form.description || undefined,
    categoryId:      form.categoryId || undefined,
    tags:            form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    productType:     (form.productType as any) || "other",
    pricingType:     form.pricingType as any,
    price:           form.price           ? parseFloat(form.price)           : undefined,
    compareAtPrice:  form.compareAtPrice  ? parseFloat(form.compareAtPrice)  : undefined,
    currency:        form.currency,
    deliveryType:    form.deliveryType    || undefined,
    downloadLimit:   form.downloadLimit   ? parseInt(form.downloadLimit)   : undefined,
    expirationDays:  form.expirationDays  ? parseInt(form.expirationDays)  : undefined,
    seoTitle:        form.seoTitle        || undefined,
    seoDescription:  form.seoDescription  || undefined,
    seoKeywords:     form.seoKeywords     || undefined,
    slug:            form.slug            || undefined,
    status:          status as any,
    visibility:      form.visibility as any,
    scheduledAt:     form.scheduledAt     || undefined,
  });

  const uploadPending = async (pid: string) => {
    if (!pendingFiles.length) return;
    setIsUploading(true);
    for (const pf of pendingFiles) {
      try {
        const ab = await pf.file.arrayBuffer();
        const b64 = btoa(new Uint8Array(ab).reduce((d, b) => d + String.fromCharCode(b), ""));
        await new Promise<void>((resolve) => {
          uploadFile.mutate(
            { data: { productId: pid, fileName: pf.name, fileType: pf.type || "application/octet-stream", fileSize: pf.size, fileData: b64 } },
            { onSettled: () => resolve() },
          );
        });
      } catch { /* continue */ }
    }
    setIsUploading(false);
  };

  const handleSubmit = (status: string) => {
    const payload = buildPayload(status);

    if (isEdit && productId) {
      updateProduct.mutate({ id: productId, data: payload }, {
        onSuccess: async (product) => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProductDashboardStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
          await uploadPending(product.id);
          setLocation(`/products/${product.id}`);
        },
      });
    } else {
      createProduct.mutate({ data: payload }, {
        onSuccess: async (product) => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetProductDashboardStatsQueryKey() });
          await uploadPending(product.id);
          setLocation(`/products/${product.id}`);
        },
      });
    }
  };

  const isPending = createProduct.isPending || updateProduct.isPending || isUploading;
  const progress = Math.round(((step - 1) / (STEPS.length - 1)) * 100);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {isEdit ? "Edit Product" : "Create Product"}
              </h1>
              <p className="text-sm text-muted-foreground">
                Step {step} of {STEPS.length} — {STEPS[step - 1].label}
              </p>
            </div>
          </div>
          {onCancel && (
            <button
              onClick={onCancel}
              className="w-9 h-9 rounded-xl border border-border/60 bg-card flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-border hover:bg-muted transition-all"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {/* Progress bar */}
        <div className="mt-4 h-1.5 rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>
      </motion.div>

      <div className="flex gap-6">
        {/* Step Sidebar */}
        <div className="hidden md:flex flex-col w-48 shrink-0">
          <div className="relative">
            {/* Connecting line */}
            <div className="absolute left-[18px] top-6 bottom-6 w-px bg-border" />
            <div className="space-y-1">
              {STEPS.map((s) => {
                const done   = step > s.id;
                const active = step === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => { if (done) setStep(s.id); }}
                    className={`relative flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left z-10 ${
                      active ? "bg-primary/15 text-primary" :
                      done   ? "text-foreground hover:bg-muted cursor-pointer" :
                               "text-muted-foreground cursor-default"
                    }`}
                    data-testid={`step-${s.id}`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 z-10 border-2 transition-all ${
                      done   ? "bg-primary border-primary" :
                      active ? "bg-primary/20 border-primary" :
                               "bg-background border-border"
                    }`}>
                      {done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />
                      ) : (
                        <span className={`text-[10px] font-bold ${active ? "text-primary" : "text-muted-foreground"}`}>{s.id}</span>
                      )}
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
          {/* Mobile step bar */}
          <div className="flex gap-1 mb-4 md:hidden">
            {STEPS.map((s) => (
              <div key={s.id} className={`h-1 flex-1 rounded-full transition-colors ${step >= s.id ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <Card className="border-border/60 shadow-lg shadow-black/20">
                <div className={`h-1 rounded-t-xl bg-gradient-to-r from-primary/60 via-primary to-primary/60`} />
                <CardContent className="p-7">
                  <StepContent
                    step={step} form={form} update={update} errors={errors}
                    categories={categories ?? []}
                    pendingFiles={pendingFiles}
                    onAddFiles={addFiles}
                    onRemoveFile={removeFile}
                  />
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex justify-between mt-5">
            {step > 1 ? (
              <Button variant="outline" onClick={back} className="gap-2 border-border/60" data-testid="button-prev-step">
                <ArrowLeft className="w-4 h-4" />Back
              </Button>
            ) : <div />}

            {step < 7 ? (
              <Button onClick={next} className="gap-2 shadow-md shadow-primary/20" data-testid="button-next-step">
                Next<ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => handleSubmit("draft")} disabled={isPending} className="border-border/60" data-testid="button-save-draft">
                  {isPending && !updateProduct.isPending ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" />Saving…</> : "Save Draft"}
                </Button>
                <Button onClick={() => handleSubmit("published")} disabled={isPending} className="gap-2 shadow-md shadow-primary/20" data-testid="button-publish">
                  {isPending ? <><Loader2 className="w-4 h-4 animate-spin" />{isUploading ? "Uploading…" : "Saving…"}</> : (isEdit ? "Save Changes" : "Publish Now")}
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
/*  Step Content router                        */
/* ─────────────────────────────────────────── */

function StepContent({
  step, form, update, errors, categories, pendingFiles, onAddFiles, onRemoveFile,
}: {
  step: number; form: FormState;
  update: (f: keyof FormState, v: string) => void;
  errors: Record<string, string>; categories: any[];
  pendingFiles: PendingFile[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
}) {
  switch (step) {
    case 1: return <Step1 form={form} update={update} errors={errors} categories={categories} />;
    case 2: return <Step2 form={form} update={update} errors={errors} />;
    case 3: return <Step3 pendingFiles={pendingFiles} onAddFiles={onAddFiles} onRemoveFile={onRemoveFile} />;
    case 4: return <Step4 form={form} update={update} />;
    case 5: return <Step5 form={form} update={update} />;
    case 6: return <Step6 form={form} update={update} />;
    case 7: return <Step7 form={form} update={update} pendingFiles={pendingFiles} />;
    default: return null;
  }
}

/* ─────────────────────────────────────────── */
/*  Step Components                            */
/* ─────────────────────────────────────────── */

function StepHeader({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {desc && <p className="text-sm text-muted-foreground mt-0.5">{desc}</p>}
    </div>
  );
}

function FieldGroup({ children }: { children: React.ReactNode }) {
  return <div className="space-y-5">{children}</div>;
}

function Step1({ form, update, errors, categories }: { form: FormState; update: (f: keyof FormState, v: string) => void; errors: Record<string, string>; categories: any[] }) {
  return (
    <FieldGroup>
      <StepHeader title="Basic Information" desc="Tell us about your product." />
      <div>
        <Label htmlFor="name" className="text-sm font-medium">Product Name *</Label>
        <Input id="name" placeholder="e.g. Ultimate React Template" value={form.name}
          onChange={(e) => update("name", e.target.value)} className="mt-1.5" data-testid="input-product-name" />
        {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
      </div>
      <div>
        <Label htmlFor="subtitle" className="text-sm font-medium">Subtitle</Label>
        <Input id="subtitle" placeholder="A short tagline shown under the title" value={form.subtitle}
          onChange={(e) => update("subtitle", e.target.value)} className="mt-1.5" data-testid="input-subtitle" />
      </div>
      <div>
        <Label htmlFor="description" className="text-sm font-medium">Description</Label>
        <Textarea id="description" placeholder="Describe your product in detail — what's included, who it's for, what problems it solves…"
          value={form.description} onChange={(e) => update("description", e.target.value)}
          className="mt-1.5 min-h-32 resize-none" data-testid="input-description" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium">Category</Label>
          <Select value={form.categoryId || ""} onValueChange={(v) => update("categoryId", v)}>
            <SelectTrigger className="mt-1.5" data-testid="select-category">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.length === 0
                ? <SelectItem value="__none" disabled>No categories available</SelectItem>
                : categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)
              }
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="tags" className="text-sm font-medium">Tags</Label>
          <div className="relative mt-1.5">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input id="tags" placeholder="react, ui, template…" value={form.tags}
              onChange={(e) => update("tags", e.target.value)} className="pl-9" data-testid="input-tags" />
          </div>
        </div>
      </div>
    </FieldGroup>
  );
}

function Step2({ form, update, errors }: { form: FormState; update: (f: keyof FormState, v: string) => void; errors: Record<string, string> }) {
  return (
    <FieldGroup>
      <StepHeader title="Product Type" desc="Choose what kind of digital product you're selling." />
      {errors.productType && <p className="text-xs text-destructive -mt-2">{errors.productType}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PRODUCT_TYPES.map((t) => (
          <motion.button
            key={t.value}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => update("productType", t.value)}
            className={`flex flex-col items-start gap-2.5 p-4 rounded-xl border-2 transition-all text-left ${
              form.productType === t.value
                ? "border-primary bg-primary/10 shadow-md shadow-primary/10"
                : "border-border hover:border-primary/40 hover:bg-muted/50"
            }`}
            data-testid={`type-${t.value}`}
          >
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${form.productType === t.value ? "bg-primary/20" : "bg-muted"}`}>
              <t.icon className={`w-5 h-5 ${form.productType === t.value ? "text-primary" : "text-muted-foreground"}`} />
            </div>
            <div>
              <p className={`text-sm font-semibold ${form.productType === t.value ? "text-primary" : ""}`}>{t.label}</p>
              <p className="text-xs text-muted-foreground leading-snug mt-0.5">{t.desc}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </FieldGroup>
  );
}

function Step3({ pendingFiles, onAddFiles, onRemoveFile }: { pendingFiles: PendingFile[]; onAddFiles: (f: FileList | File[]) => void; onRemoveFile: (id: string) => void }) {
  return (
    <FieldGroup>
      <StepHeader title="Product Files" desc="Upload the files buyers receive after purchase. Files are uploaded when you save." />
      <FileStep pendingFiles={pendingFiles} onAddFiles={onAddFiles} onRemoveFile={onRemoveFile} />
    </FieldGroup>
  );
}

function Step4({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <FieldGroup>
      <StepHeader title="Pricing" desc="Set how much your product costs." />
      <div className="flex flex-wrap gap-2">
        {[{ v: "free", l: "Free" }, { v: "one_time", l: "One-Time" }, { v: "subscription", l: "Subscription" }, { v: "payment_plan", l: "Payment Plan" }].map((p) => (
          <button key={p.v} onClick={() => update("pricingType", p.v)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all ${form.pricingType === p.v ? "border-primary bg-primary/10 text-primary shadow-sm shadow-primary/20" : "border-border hover:border-primary/40"}`}
            data-testid={`pricing-${p.v}`}>
            {p.l}
          </button>
        ))}
      </div>
      {form.pricingType !== "free" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">Price *</Label>
              <div className="relative mt-1.5">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="number" placeholder="29.00" value={form.price} onChange={(e) => update("price", e.target.value)} className="pl-9" data-testid="input-price" />
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Compare-at Price</Label>
              <div className="relative mt-1.5">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="number" placeholder="49.00" value={form.compareAtPrice} onChange={(e) => update("compareAtPrice", e.target.value)} className="pl-9" data-testid="input-compare-price" />
              </div>
            </div>
          </div>
          <div>
            <Label className="text-sm font-medium">Currency</Label>
            <Select value={form.currency} onValueChange={(v) => update("currency", v)}>
              <SelectTrigger className="mt-1.5 w-32" data-testid="select-currency"><SelectValue /></SelectTrigger>
              <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {form.price && form.compareAtPrice && parseFloat(form.compareAtPrice) > parseFloat(form.price) && (
            <div className="bg-primary/10 border border-primary/30 rounded-xl px-4 py-3 text-sm flex items-center gap-3">
              <span className="text-primary font-semibold">{Math.round((1 - parseFloat(form.price) / parseFloat(form.compareAtPrice)) * 100)}% off</span>
              <span className="line-through text-muted-foreground">${form.compareAtPrice}</span>
              <span className="font-bold text-primary">${form.price}</span>
            </div>
          )}
        </div>
      )}
    </FieldGroup>
  );
}

function Step5({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <FieldGroup>
      <StepHeader title="Delivery Settings" desc="Choose how buyers receive your product." />
      <div className="grid grid-cols-2 gap-3">
        {[
          { v: "instant_download", l: "Instant Download",   d: "Delivered immediately after purchase"  },
          { v: "email_delivery",   l: "Email Delivery",     d: "Sent to customer via email"             },
          { v: "private_link",     l: "Private Access Link",d: "Unique link per customer"               },
          { v: "membership_unlock",l: "Membership Unlock",  d: "Unlocked via membership"               },
        ].map((dt) => (
          <button key={dt.v} onClick={() => update("deliveryType", dt.v)}
            className={`flex flex-col items-start gap-1.5 p-4 rounded-xl border-2 text-left transition-all ${form.deliveryType === dt.v ? "border-primary bg-primary/10 shadow-sm shadow-primary/20" : "border-border hover:border-primary/40"}`}
            data-testid={`delivery-${dt.v}`}>
            <span className={`text-sm font-semibold ${form.deliveryType === dt.v ? "text-primary" : ""}`}>{dt.l}</span>
            <span className="text-xs text-muted-foreground leading-snug">{dt.d}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium">Download Limit</Label>
          <Input type="number" placeholder="Unlimited" value={form.downloadLimit} onChange={(e) => update("downloadLimit", e.target.value)} className="mt-1.5" data-testid="input-download-limit" />
          <p className="text-xs text-muted-foreground mt-1">Leave empty for unlimited</p>
        </div>
        <div>
          <Label className="text-sm font-medium">Expiration (days)</Label>
          <Input type="number" placeholder="Never expires" value={form.expirationDays} onChange={(e) => update("expirationDays", e.target.value)} className="mt-1.5" data-testid="input-expiration" />
          <p className="text-xs text-muted-foreground mt-1">Leave empty for no expiration</p>
        </div>
      </div>
    </FieldGroup>
  );
}

function Step6({ form, update }: { form: FormState; update: (f: keyof FormState, v: string) => void }) {
  return (
    <FieldGroup>
      <StepHeader title="SEO Settings" desc="Help search engines find your product." />
      <div>
        <Label className="text-sm font-medium">SEO Title</Label>
        <Input placeholder={form.name || "Product title for search engines"} value={form.seoTitle} onChange={(e) => update("seoTitle", e.target.value)} className="mt-1.5" data-testid="input-seo-title" />
      </div>
      <div>
        <Label className="text-sm font-medium">SEO Description</Label>
        <Textarea placeholder="Brief description for search results (150–160 characters)" value={form.seoDescription}
          onChange={(e) => update("seoDescription", e.target.value)} className="mt-1.5 resize-none" data-testid="input-seo-description" />
        <p className="text-xs text-muted-foreground mt-1">{form.seoDescription.length}/160</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium">Keywords</Label>
          <Input placeholder="keyword1, keyword2…" value={form.seoKeywords} onChange={(e) => update("seoKeywords", e.target.value)} className="mt-1.5" data-testid="input-seo-keywords" />
        </div>
        <div>
          <Label className="text-sm font-medium">URL Slug</Label>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="text-xs text-muted-foreground shrink-0 border border-border rounded-l-md px-2 py-2 bg-muted">/products/</span>
            <Input placeholder="my-product" value={form.slug} onChange={(e) => update("slug", e.target.value)} className="rounded-l-none" data-testid="input-slug" />
          </div>
        </div>
      </div>
      {(form.seoTitle || form.name) && (
        <div className="border border-border rounded-xl p-4 bg-muted/30">
          <p className="text-[11px] uppercase tracking-widest font-medium text-muted-foreground mb-3">Search Preview</p>
          <p className="text-primary text-base font-medium leading-snug">{form.seoTitle || form.name}</p>
          <p className="text-xs text-green-500 mt-0.5">earnstack.io/products/{form.slug || slugify(form.name)}</p>
          {form.seoDescription && <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{form.seoDescription}</p>}
        </div>
      )}
    </FieldGroup>
  );
}

function Step7({ form, update, pendingFiles }: { form: FormState; update: (f: keyof FormState, v: string) => void; pendingFiles: PendingFile[] }) {
  return (
    <FieldGroup>
      <StepHeader title="Review & Publish" desc="Final check before going live." />
      <div className="space-y-3">
        {[
          { v: "draft",     l: "Save as Draft", d: "Not visible to the public — finish it later"        },
          { v: "published", l: "Publish Now",   d: "Immediately visible and available to buyers"        },
          { v: "scheduled", l: "Schedule",      d: "Set a date and time to automatically go live"       },
        ].map((s) => (
          <button key={s.v} onClick={() => update("status", s.v)}
            className={`w-full flex items-start gap-4 p-4 rounded-xl border-2 text-left transition-all ${form.status === s.v ? "border-primary bg-primary/10 shadow-sm shadow-primary/20" : "border-border hover:border-primary/30"}`}
            data-testid={`status-${s.v}`}>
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
          <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => update("scheduledAt", e.target.value)} className="mt-1.5" data-testid="input-scheduled-at" />
        </div>
      )}

      <div>
        <Label className="text-sm font-medium">Visibility</Label>
        <Select value={form.visibility} onValueChange={(v) => update("visibility", v)}>
          <SelectTrigger className="mt-1.5 w-40" data-testid="select-visibility"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="public">Public</SelectItem>
            <SelectItem value="unlisted">Unlisted</SelectItem>
            <SelectItem value="private">Private</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary */}
      <div className="rounded-xl border border-border bg-muted/20 overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Summary</p>
        </div>
        <div className="px-4 py-2 divide-y divide-border/50">
          <SummaryRow label="Name"     value={form.name || "—"} />
          {form.productType && <SummaryRow label="Type"  value={PRODUCT_TYPES.find((t) => t.value === form.productType)?.label ?? form.productType} />}
          <SummaryRow label="Pricing"  value={form.pricingType === "free" ? "Free" : form.price ? `$${form.price} ${form.currency}` : "Not set"} />
          <SummaryRow label="Delivery" value={form.deliveryType?.replace(/_/g, " ") ?? "Not set"} />
          <SummaryRow label="Visibility" value={form.visibility} />
          {pendingFiles.length > 0 && <SummaryRow label="Files" value={`${pendingFiles.length} file${pendingFiles.length > 1 ? "s" : ""} queued`} />}
        </div>
      </div>
    </FieldGroup>
  );
}

/* ─────────────────────────────────────────── */
/*  File Drop Zone Component                   */
/* ─────────────────────────────────────────── */

function FileStep({ pendingFiles, onAddFiles, onRemoveFile }: {
  pendingFiles: PendingFile[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onDragOver  = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const onDragLeave = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const onDrop      = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    if (e.dataTransfer.files.length) onAddFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={onDragOver} onDragEnter={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center gap-3 text-center transition-all cursor-pointer select-none ${
          isDragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50 hover:bg-muted/20"
        }`}
      >
        <motion.div animate={isDragging ? { scale: 1.2, rotate: -5 } : { scale: 1, rotate: 0 }} transition={{ duration: 0.2 }}>
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isDragging ? "bg-primary/20" : "bg-muted"}`}>
            <Download className={`w-7 h-7 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
          </div>
        </motion.div>
        <div>
          <p className="font-semibold">{isDragging ? "Drop to add files" : "Drag & drop files here"}</p>
          <p className="text-sm text-muted-foreground mt-1">PDF, ZIP, MP4, MP3, images, and more</p>
        </div>
        <Button variant="outline" size="sm" type="button"
          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          data-testid="button-browse-files">
          Browse Files
        </Button>
      </div>

      <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) { onAddFiles(e.target.files); e.target.value = ""; } }} />

      {pendingFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {pendingFiles.length} file{pendingFiles.length > 1 ? "s" : ""} queued
          </p>
          <AnimatePresence>
            {pendingFiles.map((pf) => {
              const Icon = getFileIcon(pf.type);
              return (
                <motion.div key={pf.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-muted/20 group">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{pf.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(pf.size)}</p>
                  </div>
                  <button type="button" onClick={() => onRemoveFile(pf.id)}
                    className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <p className="text-xs text-muted-foreground">Max 500 MB per file.</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium capitalize">{value}</span>
    </div>
  );
}
