import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useGetProduct,
  useFetchProductAnalytics,
  useListProductFiles,
  useDeleteProduct,
  usePublishProduct,
  getListProductsQueryKey,
  getGetProductDashboardStatsQueryKey,
  getGetProductQueryKey,
  getFetchProductAnalyticsQueryKey,
  getListProductFilesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DollarSign,
  ShoppingCart,
  Download,
  TrendingUp,
  ArrowLeft,
  Pencil,
  Globe,
  Trash2,
  Package,
  File,
  AlertCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useState } from "react";

const PRODUCT_TYPE_LABELS: Record<string, string> = {
  ebook: "Ebook", pdf: "PDF", template: "Template", digital_download: "Digital Download",
  video_course: "Video Course", audio_product: "Audio Product", membership_resource: "Membership",
  software: "Software", ai_prompt_pack: "AI Prompt Pack", bundle: "Bundle", other: "Other",
};

const STATUS_COLORS: Record<string, string> = {
  published: "bg-primary/20 text-primary border-primary/30",
  draft: "bg-muted text-muted-foreground border-border",
  scheduled: "bg-accent/20 text-accent border-accent/30",
};

const PERIODS = ["7d", "30d", "90d", "1y"] as const;

export function ProductDetail({ id }: { id: string }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<"7d" | "30d" | "90d" | "1y">("30d");

  const { data: product, isLoading: productLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });
  const { data: analytics, isLoading: analyticsLoading } = useFetchProductAnalytics(id, period, {
    query: { enabled: !!id, queryKey: getFetchProductAnalyticsQueryKey(id, period) },
  });
  const { data: files, isLoading: filesLoading } = useListProductFiles(id, {
    query: { enabled: !!id, queryKey: getListProductFilesQueryKey(id) },
  });

  const deleteProduct = useDeleteProduct();
  const publishProduct = usePublishProduct();

  const handleDelete = () => {
    if (!confirm("Delete this product?")) return;
    deleteProduct.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetProductDashboardStatsQueryKey() });
        setLocation("/");
      },
    });
  };

  const handlePublish = () => {
    publishProduct.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
      },
    });
  };

  if (productLoading) {
    return (
      <AppLayout>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!product) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center gap-4 py-20">
          <AlertCircle className="w-12 h-12 text-destructive" />
          <h2 className="text-xl font-semibold">Product not found</h2>
          <Link href="/"><Button variant="outline"><ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard</Button></Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex flex-col gap-8">
        {/* Header */}
        <div>
          <Link href="/">
            <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Back to Products
            </button>
          </Link>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <Package className="w-8 h-8 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold tracking-tight">{product.name}</h1>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_COLORS[product.status] ?? STATUS_COLORS.draft}`}>
                    {product.status}
                  </span>
                </div>
                {product.subtitle && <p className="text-muted-foreground mt-1">{product.subtitle}</p>}
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="secondary">{PRODUCT_TYPE_LABELS[product.productType] ?? product.productType}</Badge>
                  {product.categoryName && <Badge variant="outline">{product.categoryName}</Badge>}
                  <span className="text-xs text-muted-foreground">{product.pricingType === "free" ? "Free" : `$${product.price}`} {product.currency}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href={`/products/${id}/edit`}>
                <Button variant="outline" className="gap-2" data-testid="button-edit-product">
                  <Pencil className="w-4 h-4" />
                  Edit
                </Button>
              </Link>
              {product.status !== "published" && (
                <Button onClick={handlePublish} className="gap-2" data-testid="button-publish-product">
                  <Globe className="w-4 h-4" />
                  Publish
                </Button>
              )}
              <Button variant="destructive" onClick={handleDelete} className="gap-2" data-testid="button-delete-product">
                <Trash2 className="w-4 h-4" />
                Delete
              </Button>
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { title: "Revenue", value: `$${Number(analytics?.revenue ?? product.totalRevenue).toLocaleString()}`, icon: DollarSign, accent: "accent" as const },
            { title: "Sales", value: String(analytics?.sales ?? product.totalSales), icon: ShoppingCart, accent: "primary" as const },
            { title: "Downloads", value: String(analytics?.downloads ?? product.totalDownloads), icon: Download },
            { title: "Conversion", value: `${(analytics?.conversionRate ?? product.conversionRate ?? 0).toFixed(1)}%`, icon: TrendingUp, accent: "primary" as const },
          ].map((s, i) => (
            <motion.div key={s.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground">{s.title}</CardTitle>
                  <s.icon className={`w-4 h-4 ${s.accent === "accent" ? "text-accent" : s.accent === "primary" ? "text-primary" : "text-muted-foreground"}`} />
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {analyticsLoading ? <Skeleton className="h-7 w-16" /> : (
                    <div className={`text-2xl font-bold ${s.accent === "accent" ? "text-accent" : ""}`}>{s.value}</div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Revenue Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">Revenue Over Time</CardTitle>
            <div className="flex gap-1 bg-muted rounded-lg p-1">
              {PERIODS.map((p) => (
                <button key={p} onClick={() => setPeriod(p)} className={`px-2 py-1 text-xs rounded-md font-medium transition-colors ${period === p ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {p}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? <Skeleton className="h-48 w-full" /> : analytics?.revenueChart && analytics.revenueChart.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={analytics.revenueChart}>
                  <defs>
                    <linearGradient id="productRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(142 71% 45%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(142 71% 45%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 13% 18%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(220 9% 55%)" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(220 9% 55%)" }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(220 13% 12%)", border: "1px solid hsl(220 13% 18%)", borderRadius: "8px", fontSize: "12px" }} />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(142 71% 45%)" fill="url(#productRevGrad)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No analytics data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Files */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Product Files</CardTitle>
          </CardHeader>
          <CardContent>
            {filesLoading ? (
              <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : files && files.length > 0 ? (
              <div className="space-y-2">
                {files.map((f) => (
                  <div key={f.id} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/30 transition-colors" data-testid={`row-file-${f.id}`}>
                    <File className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{f.originalName}</p>
                      <p className="text-xs text-muted-foreground">{f.fileType} &bull; {(f.fileSize / 1024).toFixed(1)} KB &bull; {f.downloadCount} downloads</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-6 text-center">No files uploaded yet</div>
            )}
          </CardContent>
        </Card>

        {/* Product Info */}
        {product.description && (
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold">Description</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{product.description}</p>
            </CardContent>
          </Card>
        )}

        {/* SEO Preview */}
        {product.seoTitle && (
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold">SEO Preview</CardTitle></CardHeader>
            <CardContent>
              <div className="border border-border rounded-lg p-4 bg-muted/30">
                <p className="text-primary text-base font-medium">{product.seoTitle}</p>
                <p className="text-xs text-accent mt-0.5">{`${window.location.origin}/products/${product.slug ?? id}`}</p>
                {product.seoDescription && <p className="text-sm text-muted-foreground mt-1">{product.seoDescription}</p>}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
