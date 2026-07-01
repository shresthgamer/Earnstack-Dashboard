import { useState } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useGetProductDashboardStats,
  useListProducts,
  useDeleteProduct,
  usePublishProduct,
  getListProductsQueryKey,
  getGetProductDashboardStatsQueryKey,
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
  Package, CheckCircle2, FileEdit, Plus, Search, LayoutGrid, List,
  MoreVertical, Eye, Pencil, Trash2, Globe, Printer, BookOpen,
  FileText, Layout, Download, Video, Music, Users, Code, Sparkles,
  Box, HelpCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CreateProductForm } from "@/pages/CreateProduct";

/* ─────────────────────────────────────────── */
/*  Config maps                                */
/* ─────────────────────────────────────────── */

const TYPE_META: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  ebook:               { label: "Ebook",           icon: BookOpen,   color: "text-emerald-400", bg: "bg-emerald-500/15 border-emerald-500/20" },
  pdf:                 { label: "PDF",              icon: FileText,   color: "text-rose-400",    bg: "bg-rose-500/15 border-rose-500/20"       },
  template:            { label: "Template",         icon: Layout,     color: "text-blue-400",    bg: "bg-blue-500/15 border-blue-500/20"       },
  digital_download:    { label: "Download",         icon: Download,   color: "text-violet-400",  bg: "bg-violet-500/15 border-violet-500/20"   },
  video_course:        { label: "Video Course",     icon: Video,      color: "text-orange-400",  bg: "bg-orange-500/15 border-orange-500/20"   },
  audio_product:       { label: "Audio",            icon: Music,      color: "text-pink-400",    bg: "bg-pink-500/15 border-pink-500/20"       },
  membership_resource: { label: "Membership",       icon: Users,      color: "text-teal-400",    bg: "bg-teal-500/15 border-teal-500/20"       },
  software:            { label: "Software",         icon: Code,       color: "text-indigo-400",  bg: "bg-indigo-500/15 border-indigo-500/20"   },
  ai_prompt_pack:      { label: "AI Prompts",       icon: Sparkles,   color: "text-yellow-400",  bg: "bg-yellow-500/15 border-yellow-500/20"   },
  bundle:              { label: "Bundle",           icon: Box,        color: "text-primary",     bg: "bg-primary/15 border-primary/20"         },
  other:               { label: "Other",            icon: HelpCircle, color: "text-slate-400",   bg: "bg-slate-500/15 border-slate-500/20"     },
};

const STATUS_CONFIG: Record<string, { label: string; dot: string; text: string }> = {
  published: { label: "Published", dot: "bg-primary",          text: "text-primary"          },
  draft:     { label: "Draft",     dot: "bg-muted-foreground", text: "text-muted-foreground" },
  scheduled: { label: "Scheduled", dot: "bg-accent",           text: "text-accent"           },
};

const typeMeta = (t: string) => TYPE_META[t] ?? TYPE_META.other;

/* ─────────────────────────────────────────── */
/*  Dashboard                                  */
/* ─────────────────────────────────────────── */

export function Dashboard() {
  const queryClient = useQueryClient();
  const [search, setSearch]         = useState("");
  const [status, setStatus]         = useState("all");
  const [viewMode, setViewMode]     = useState<"grid" | "list">("grid");
  const [showCreate, setShowCreate] = useState(false);

  const { data: stats, isLoading: statsLoading } = useGetProductDashboardStats();
  const { data: productsData, isLoading: productsLoading } = useListProducts({
    status: status === "all" ? undefined : (status as any),
    search: search || undefined,
    limit: 50,
  });

  const deleteProduct  = useDeleteProduct();
  const publishProduct = usePublishProduct();

  const handleDelete = (id: string) => {
    deleteProduct.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetProductDashboardStatsQueryKey() });
      },
    });
  };

  const handlePublish = (id: string) => {
    publishProduct.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetProductDashboardStatsQueryKey() });
      },
    });
  };

  const products = productsData?.products ?? [];

  return (
    <AppLayout>
      <div className="flex flex-col gap-8">

        {/* ── Hero Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="relative overflow-hidden rounded-2xl border border-border/60 bg-card p-7 print:hidden"
        >
          {/* Gradient orbs */}
          <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-accent/8 blur-2xl" />

          <div className="relative flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="w-9 h-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
                  <Package className="w-4.5 h-4.5 text-primary" />
                </div>
                <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                  Products
                </h1>
              </div>
              <p className="text-muted-foreground text-sm">Manage and publish your digital products.</p>
            </div>
            <div className="flex items-center gap-2.5">
              {!showCreate && (
                <Button variant="outline" onClick={() => window.print()} className="gap-2 border-border/60">
                  <Printer className="w-4 h-4" />Export PDF
                </Button>
              )}
              {!showCreate && (
                <Button
                  onClick={() => setShowCreate(true)}
                  className="gap-2 shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
                  data-testid="button-create-product"
                >
                  <Plus className="w-4 h-4" />Create Product
                </Button>
              )}
            </div>
          </div>
        </motion.div>

        {showCreate ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <CreateProductForm onCancel={() => setShowCreate(false)} />
          </motion.div>
        ) : (
          <>
            {/* ── Stat Cards ── */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { index: 0, title: "Total Products", value: stats?.totalProducts  ?? 0, icon: Package,      accent: false, loading: statsLoading },
                { index: 1, title: "Published",      value: stats?.publishedProducts ?? 0, icon: CheckCircle2, accent: true,  loading: statsLoading },
                { index: 2, title: "Drafts",         value: stats?.draftProducts   ?? 0, icon: FileEdit,     accent: false, loading: statsLoading },
              ].map((s) => <StatCard key={s.title} {...s} />)}
            </div>

            {/* ── Products Section ── */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.35 }}>

              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3 mb-5 print:hidden">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Search products…" className="pl-9 bg-card border-border/60"
                    value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search" />
                </div>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="w-38 bg-card border-border/60" data-testid="select-status">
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
                  {(["grid", "list"] as const).map((m) => (
                    <button key={m} onClick={() => setViewMode(m)}
                      className={`p-1.5 rounded transition-colors ${viewMode === m ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}
                      data-testid={`button-${m}-view`}>
                      {m === "grid" ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Products */}
              {productsLoading ? (
                <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" : "flex flex-col gap-3"}>
                  {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
                </div>
              ) : products.length === 0 ? (
                <EmptyProducts onCreateClick={() => setShowCreate(true)} />
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <AnimatePresence>
                    {products.map((product, i) => (
                      <motion.div key={product.id}
                        initial={{ opacity: 0, y: 14, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ delay: i * 0.05, duration: 0.3 }}
                        layout>
                        <ProductCard product={product} onDelete={handleDelete} onPublish={handlePublish} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="rounded-xl border border-border/60 overflow-hidden bg-card">
                  <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 px-5 py-3 text-xs font-semibold text-muted-foreground border-b border-border/60 bg-muted/20 uppercase tracking-wide">
                    <span>Product</span><span>Status</span><span>Type</span><span />
                  </div>
                  <AnimatePresence>
                    {products.map((product, i) => (
                      <motion.div key={product.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                        transition={{ delay: i * 0.03 }} layout>
                        <ProductRow product={product} onDelete={handleDelete} onPublish={handlePublish} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          </>
        )}
      </div>
    </AppLayout>
  );
}

/* ─────────────────────────────────────────── */
/*  Stat Card                                  */
/* ─────────────────────────────────────────── */

function StatCard({ index, title, value, icon: Icon, accent, loading }: {
  index: number; title: string; value: number; icon: any; accent: boolean; loading: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: "easeOut" }}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      className="relative rounded-2xl border border-border/60 bg-card overflow-hidden group"
    >
      {accent && <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-primary/3 to-transparent pointer-events-none" />
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent ? "bg-primary/15 border border-primary/20" : "bg-muted border border-border/40"}`}>
            <Icon className={`w-4 h-4 ${accent ? "text-primary" : "text-muted-foreground"}`} />
          </div>
        </div>
        {loading
          ? <Skeleton className="h-9 w-20" />
          : <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.08 + 0.2 }}>
              <span className={`text-3xl font-bold tabular-nums tracking-tight ${accent ? "text-primary" : ""}`}>{value.toLocaleString()}</span>
            </motion.div>
        }
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────── */
/*  Product Card (grid)                        */
/* ─────────────────────────────────────────── */

function ProductCard({ product, onDelete, onPublish }: { product: any; onDelete: (id: string) => void; onPublish: (id: string) => void }) {
  const status = STATUS_CONFIG[product.status] ?? STATUS_CONFIG.draft;
  const meta   = typeMeta(product.productType);
  const Icon   = meta.icon;

  return (
    <motion.div
      whileHover={{ y: -3, transition: { duration: 0.18 } }}
      className="rounded-2xl border border-border/60 bg-card hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all overflow-hidden group"
      data-testid={`card-product-${product.id}`}
    >
      {/* Top colour strip */}
      <div className={`h-1 bg-gradient-to-r ${
        product.productType === "ebook"            ? "from-emerald-500/80 to-emerald-600/40" :
        product.productType === "pdf"              ? "from-rose-500/80 to-rose-600/40"       :
        product.productType === "template"         ? "from-blue-500/80 to-blue-600/40"       :
        product.productType === "digital_download" ? "from-violet-500/80 to-violet-600/40"   :
        product.productType === "video_course"     ? "from-orange-500/80 to-orange-600/40"   :
        product.productType === "audio_product"    ? "from-pink-500/80 to-pink-600/40"       :
        product.productType === "software"         ? "from-indigo-500/80 to-indigo-600/40"   :
        product.productType === "ai_prompt_pack"   ? "from-yellow-500/80 to-yellow-600/40"   :
        product.productType === "bundle"           ? "from-primary/80 to-primary/40"          :
        "from-slate-500/80 to-slate-600/40"
      }`} />

      <div className="p-5">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${meta.bg}`}>
              <Icon className={`w-5.5 h-5.5 ${meta.color}`} />
            </div>
            <div className="min-w-0">
              <Link href={`/products/${product.id}`}>
                <p className="font-semibold text-sm leading-snug hover:text-primary transition-colors cursor-pointer truncate max-w-[160px]"
                  data-testid={`text-product-name-${product.id}`}>
                  {product.name}
                </p>
              </Link>
              <span className={`inline-flex items-center gap-1 text-xs mt-1 px-2 py-0.5 rounded-full border ${meta.bg} ${meta.color}`}>
                {meta.label}
              </span>
            </div>
          </div>
          <ProductActions product={product} onDelete={onDelete} onPublish={onPublish} />
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border/40">
          <div className="flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            <span className={`text-xs font-medium ${status.text}`}>{status.label}</span>
          </div>
          {product.pricingType === "free"
            ? <span className="text-xs font-bold text-muted-foreground">Free</span>
            : product.price != null
              ? <span className="text-sm font-bold text-foreground">${Number(product.price).toLocaleString()}</span>
              : null
          }
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────── */
/*  Product Row (list)                         */
/* ─────────────────────────────────────────── */

function ProductRow({ product, onDelete, onPublish }: { product: any; onDelete: (id: string) => void; onPublish: (id: string) => void }) {
  const status = STATUS_CONFIG[product.status] ?? STATUS_CONFIG.draft;
  const meta   = typeMeta(product.productType);
  const Icon   = meta.icon;

  return (
    <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 px-5 py-3.5 border-b border-border/40 last:border-0 hover:bg-muted/20 transition-colors items-center group"
      data-testid={`row-product-${product.id}`}>
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${meta.bg}`}>
          <Icon className={`w-4 h-4 ${meta.color}`} />
        </div>
        <div className="min-w-0">
          <Link href={`/products/${product.id}`}>
            <p className="text-sm font-medium truncate hover:text-primary cursor-pointer transition-colors">{product.name}</p>
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
        <span className={`text-xs font-medium ${status.text}`}>{status.label}</span>
      </div>
      <span className={`text-xs px-2 py-0.5 rounded-full border ${meta.bg} ${meta.color} w-fit`}>{meta.label}</span>
      <ProductActions product={product} onDelete={onDelete} onPublish={onPublish} />
    </div>
  );
}

/* ─────────────────────────────────────────── */
/*  Product Actions dropdown                   */
/* ─────────────────────────────────────────── */

function ProductActions({ product, onDelete, onPublish }: { product: any; onDelete: (id: string) => void; onPublish: (id: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="w-7 h-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity print:hidden"
          data-testid={`button-actions-${product.id}`}>
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem asChild>
          <Link href={`/products/${product.id}`} className="cursor-pointer"><Eye className="w-4 h-4 mr-2" />View</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/products/${product.id}/edit`} className="cursor-pointer"><Pencil className="w-4 h-4 mr-2" />Edit</Link>
        </DropdownMenuItem>
        {product.status !== "published" && (
          <DropdownMenuItem onClick={() => onPublish(product.id)}>
            <Globe className="w-4 h-4 mr-2" />Publish
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onDelete(product.id)} className="text-destructive focus:text-destructive">
          <Trash2 className="w-4 h-4 mr-2" />Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─────────────────────────────────────────── */
/*  Empty State                                */
/* ─────────────────────────────────────────── */

function EmptyProducts({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-2xl border border-dashed border-border/60 p-16 flex flex-col items-center gap-5 text-center bg-card/40"
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center"
      >
        <Package className="w-9 h-9 text-primary" />
      </motion.div>
      <div>
        <h3 className="font-bold text-xl">No products yet</h3>
        <p className="text-muted-foreground text-sm mt-1.5 max-w-xs">
          Create your first digital product and start selling to your audience.
        </p>
      </div>
      <Button onClick={onCreateClick} className="gap-2 shadow-lg shadow-primary/25 mt-1">
        <Plus className="w-4 h-4" />Create Your First Product
      </Button>
    </motion.div>
  );
}
