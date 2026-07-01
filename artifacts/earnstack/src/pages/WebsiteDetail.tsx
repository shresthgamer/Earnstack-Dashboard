import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Globe, FileText, Plus, MoreHorizontal, Trash2, Edit3,
  Copy, Settings, Rocket, Eye, BarChart3, GitBranch, Funnel,
  Home, Star, CheckCircle, XCircle, ExternalLink, Monitor, Tablet,
  Smartphone, Search, PenTool, Target, Layers, Image,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useGetWebsite, useUpdateWebsite, usePublishWebsite,
  useListPages, useCreatePage, useDeletePage, useDuplicatePage,
  useListFunnels, useCreateFunnel, useDeleteFunnel,
} from "@/lib/website-api";

const PAGE_TYPES = [
  { value: "home", label: "Home" },
  { value: "about", label: "About" },
  { value: "contact", label: "Contact" },
  { value: "pricing", label: "Pricing" },
  { value: "blog", label: "Blog" },
  { value: "landing", label: "Landing Page" },
  { value: "thank-you", label: "Thank You" },
  { value: "faq", label: "FAQ" },
  { value: "team", label: "Team" },
  { value: "portfolio", label: "Portfolio" },
  { value: "legal", label: "Legal" },
  { value: "custom", label: "Custom" },
];

const FUNNEL_STEP_COLORS: Record<string, string> = {
  landing: "#3b82f6",
  sales: "#8b5cf6",
  checkout: "#10b981",
  upsell: "#f59e0b",
  downsell: "#ef4444",
  "thank-you": "#06b6d4",
  booking: "#ec4899",
  "lead-magnet": "#84cc16",
  quiz: "#f97316",
};

const FUNNEL_STEP_ICONS: Record<string, string> = {
  landing: "🛬",
  sales: "💰",
  checkout: "🛒",
  upsell: "⬆️",
  downsell: "⬇️",
  "thank-you": "🎉",
  booking: "📅",
  "lead-magnet": "🎁",
  quiz: "❓",
  webinar: "🎥",
  application: "📝",
};

/* ─── Funnel Flow Canvas ─── */
function FunnelCanvas({ funnel, websiteId, onUpdate }: { funnel: any; websiteId: string; onUpdate: () => void }) {
  const steps: any[] = funnel.steps ?? [];
  const edges: any[] = funnel.edges ?? [];

  const getStepById = (id: string) => steps.find((s: any) => s.id === id);

  const canvasWidth = Math.max(...steps.map((s: any) => s.position.x + 200), 900);
  const canvasHeight = Math.max(...steps.map((s: any) => s.position.y + 140), 400);

  return (
    <div className="relative bg-background/50 rounded-xl border border-border overflow-auto" style={{ minHeight: 300, height: canvasHeight + 40 }}>
      <svg className="absolute inset-0 pointer-events-none" width={canvasWidth} height={canvasHeight + 40}>
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="hsl(var(--primary))" fillOpacity="0.6" />
          </marker>
        </defs>
        {edges.map((edge: any) => {
          const src = getStepById(edge.source);
          const tgt = getStepById(edge.target);
          if (!src || !tgt) return null;
          const x1 = src.position.x + 120;
          const y1 = src.position.y + 50;
          const x2 = tgt.position.x;
          const y2 = tgt.position.y + 50;
          const cx = (x1 + x2) / 2;
          return (
            <path key={edge.id}
              d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
              stroke="hsl(var(--primary))" strokeWidth="2" strokeOpacity="0.5"
              fill="none" markerEnd="url(#arrowhead)" strokeDasharray="4 2" />
          );
        })}
      </svg>
      {steps.map((step: any) => {
        const color = FUNNEL_STEP_COLORS[step.type] ?? "#6b7280";
        const emoji = FUNNEL_STEP_ICONS[step.type] ?? "📄";
        return (
          <div key={step.id} className="absolute"
            style={{ left: step.position.x, top: step.position.y, width: 120 }}>
            <div className="bg-card border-2 rounded-xl p-3 text-center shadow-lg transition-shadow hover:shadow-xl cursor-pointer"
              style={{ borderColor: `${color}66` }}>
              <div className="text-2xl mb-1">{emoji}</div>
              <div className="text-xs font-semibold text-foreground leading-tight">{step.title}</div>
              <div className="text-[10px] text-muted-foreground capitalize mt-0.5">{step.type}</div>
              <div className="mt-2 flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                <Eye className="w-2.5 h-2.5" />
                {Math.floor(Math.random() * 1000)} views
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Tabs ─── */
const TABS = [
  { id: "pages", label: "Pages", icon: FileText },
  { id: "funnels", label: "Funnels", icon: Target },
  { id: "seo", label: "SEO", icon: Search },
  { id: "design", label: "Design", icon: PenTool },
  { id: "settings", label: "Settings", icon: Settings },
];

export function WebsiteDetail({ id }: { id: string }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [tab, setTab] = useState("pages");
  const [showCreatePage, setShowCreatePage] = useState(false);
  const [showCreateFunnel, setShowCreateFunnel] = useState(false);
  const [selectedFunnel, setSelectedFunnel] = useState<string | null>(null);
  const [pageForm, setPageForm] = useState({ title: "", slug: "", type: "custom" });
  const [funnelForm, setFunnelForm] = useState({ name: "", description: "" });

  const websiteQuery = useGetWebsite(id);
  const pagesQuery = useListPages(id);
  const funnelsQuery = useListFunnels(id);
  const updateWebsite = useUpdateWebsite();
  const publishWebsite = usePublishWebsite();
  const createPage = useCreatePage();
  const deletePage = useDeletePage();
  const duplicatePage = useDuplicatePage();
  const createFunnel = useCreateFunnel();
  const deleteFunnel = useDeleteFunnel();

  const website = websiteQuery.data;
  const pages: any[] = pagesQuery.data ?? [];
  const funnels: any[] = funnelsQuery.data ?? [];

  const handlePublish = () => {
    publishWebsite.mutate(id, {
      onSuccess: () => { toast({ title: "Website published!" }); websiteQuery.refetch(); },
      onError: () => toast({ title: "Publish failed", variant: "destructive" }),
    });
  };

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageForm.title || !pageForm.slug) return;
    createPage.mutate({ websiteId: id, data: pageForm }, {
      onSuccess: () => {
        toast({ title: "Page created!" });
        setShowCreatePage(false);
        setPageForm({ title: "", slug: "", type: "custom" });
        pagesQuery.refetch();
      },
      onError: (err: any) => toast({ title: err.message, variant: "destructive" }),
    });
  };

  const handleCreateFunnel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!funnelForm.name) return;
    createFunnel.mutate({ websiteId: id, data: funnelForm }, {
      onSuccess: (funnel) => {
        toast({ title: "Funnel created!" });
        setShowCreateFunnel(false);
        setFunnelForm({ name: "", description: "" });
        setSelectedFunnel(funnel.id);
        funnelsQuery.refetch();
      },
    });
  };

  if (websiteQuery.isLoading) {
    return <AppLayout><div className="max-w-6xl mx-auto space-y-6 animate-pulse">
      <div className="h-32 bg-card border border-border rounded-2xl" />
      <div className="h-64 bg-card border border-border rounded-2xl" />
    </div></AppLayout>;
  }

  if (!website) {
    return <AppLayout><div className="text-center py-20">
      <p className="text-muted-foreground mb-4">Website not found</p>
      <Button variant="outline" onClick={() => navigate("/websites")}>Back to Websites</Button>
    </div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Back */}
        <button onClick={() => navigate("/websites")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />All Websites
        </button>

        {/* Header */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: `${website.primaryColor ?? "#7c3aed"}22`, border: `2px solid ${website.primaryColor ?? "#7c3aed"}44` }}>
                <Globe className="w-7 h-7" style={{ color: website.primaryColor ?? "#7c3aed" }} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">{website.name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded border border-border">
                    earnstack.io/{website.slug}
                  </code>
                  <Badge variant="outline" className={`text-[10px] ${website.status === "published" ? "border-green-500/40 text-green-400" : "border-yellow-500/40 text-yellow-400"}`}>
                    {website.status}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button variant="outline" size="sm" className="gap-2"
                onClick={() => navigate(`/websites/${id}/builder`)}>
                <Edit3 className="w-3.5 h-3.5" />Edit Pages
              </Button>
              {website.status !== "published" && (
                <Button size="sm" className="gap-2" onClick={handlePublish} disabled={publishWebsite.isPending}>
                  <Rocket className="w-3.5 h-3.5" />{publishWebsite.isPending ? "Publishing…" : "Publish"}
                </Button>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-border">
            {[
              { label: "Pages", value: website.totalPages, icon: FileText },
              { label: "Visitors", value: website.totalVisitors.toLocaleString(), icon: Eye },
              { label: "Funnels", value: funnels.length, icon: Target },
              { label: "Industry", value: website.industry ?? "—", icon: Star },
            ].map((s) => (
              <div key={s.label}>
                <div className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                  <s.icon className="w-3 h-3" />{s.label}
                </div>
                <div className="font-semibold text-foreground text-sm">{s.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-card border border-border rounded-xl p-1 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center ${tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <t.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>

            {/* PAGES TAB */}
            {tab === "pages" && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-foreground">{pages.length} pages</h3>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => navigate(`/websites/${id}/builder`)} className="gap-2">
                      <Edit3 className="w-3.5 h-3.5" />Open Builder
                    </Button>
                    <Button size="sm" className="gap-2" onClick={() => setShowCreatePage(true)}>
                      <Plus className="w-3.5 h-3.5" />Add Page
                    </Button>
                  </div>
                </div>

                <AnimatePresence>
                  {showCreatePage && (
                    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleCreatePage}
                      className="bg-card border border-primary/30 rounded-xl p-4 overflow-hidden space-y-3">
                      <h4 className="font-semibold text-sm text-foreground">New Page</h4>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">Page Title *</label>
                          <Input value={pageForm.title} onChange={(e) => {
                            const title = e.target.value;
                            setPageForm(f => ({ ...f, title, slug: f.slug || title.toLowerCase().replace(/\s+/g, "-") }));
                          }} placeholder="About Us" className="bg-background" />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">Slug *</label>
                          <Input value={pageForm.slug} onChange={(e) => setPageForm(f => ({ ...f, slug: e.target.value }))}
                            placeholder="about" className="bg-background font-mono text-sm" />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                          <Select value={pageForm.type} onValueChange={(v) => setPageForm(f => ({ ...f, type: v }))}>
                            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {PAGE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowCreatePage(false)}>Cancel</Button>
                        <Button type="submit" size="sm" disabled={createPage.isPending}>
                          {createPage.isPending ? "Creating…" : "Create Page"}
                        </Button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {pagesQuery.isLoading ? (
                  <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 bg-card border border-border rounded-xl animate-pulse" />)}</div>
                ) : pages.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="w-8 h-8 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No pages yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pages.map((page: any) => (
                      <motion.div key={page.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-4 group hover:border-primary/30 transition-colors">
                        <div className="text-base">{page.isHomePage ? "🏠" : "📄"}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground text-sm">{page.title}</span>
                            {page.isHomePage && <Badge variant="outline" className="text-[10px] border-blue-500/30 text-blue-400">Home</Badge>}
                            <Badge variant="outline" className={`text-[10px] ${page.status === "published" ? "border-green-500/30 text-green-400" : "border-yellow-500/30 text-yellow-400"}`}>
                              {page.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">/{page.slug} · {page.type}</div>
                        </div>
                        <div className="text-xs text-muted-foreground hidden sm:block">
                          {(page.content?.length ?? 0)} blocks
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5"
                            onClick={() => navigate(`/websites/${id}/builder/${page.id}`)}>
                            <Edit3 className="w-3 h-3" />Edit
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => navigate(`/websites/${id}/builder/${page.id}`)}>
                                <Edit3 className="w-4 h-4 mr-2" />Edit in Builder
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => duplicatePage.mutate({ websiteId: id, pageId: page.id }, { onSuccess: () => pagesQuery.refetch() })}>
                                <Copy className="w-4 h-4 mr-2" />Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive"
                                onClick={() => deletePage.mutate({ websiteId: id, pageId: page.id }, { onSuccess: () => pagesQuery.refetch() })}>
                                <Trash2 className="w-4 h-4 mr-2" />Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* FUNNELS TAB */}
            {tab === "funnels" && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-foreground">{funnels.length} funnels</h3>
                  <Button size="sm" className="gap-2" onClick={() => setShowCreateFunnel(true)}>
                    <Plus className="w-3.5 h-3.5" />New Funnel
                  </Button>
                </div>

                <AnimatePresence>
                  {showCreateFunnel && (
                    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleCreateFunnel}
                      className="bg-card border border-primary/30 rounded-xl p-4 overflow-hidden space-y-3">
                      <h4 className="font-semibold text-sm text-foreground">New Funnel</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">Funnel Name *</label>
                          <Input value={funnelForm.name} onChange={(e) => setFunnelForm(f => ({ ...f, name: e.target.value }))}
                            placeholder="Lead Generation Funnel" className="bg-background" />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">Description</label>
                          <Input value={funnelForm.description} onChange={(e) => setFunnelForm(f => ({ ...f, description: e.target.value }))}
                            placeholder="Optional description" className="bg-background" />
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateFunnel(false)}>Cancel</Button>
                        <Button type="submit" size="sm" disabled={createFunnel.isPending}>
                          {createFunnel.isPending ? "Creating…" : "Create Funnel"}
                        </Button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {funnels.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-xl">
                    <Target className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm mb-4">No funnels yet. Build your first conversion funnel.</p>
                    <Button size="sm" variant="outline" onClick={() => setShowCreateFunnel(true)} className="gap-2">
                      <Plus className="w-3.5 h-3.5" />Create Funnel
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {funnels.map((funnel: any) => (
                      <div key={funnel.id} className="bg-card border border-border rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                          <div>
                            <h4 className="font-semibold text-foreground text-sm">{funnel.name}</h4>
                            {funnel.description && <p className="text-xs text-muted-foreground">{funnel.description}</p>}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={`text-[10px] ${funnel.status === "active" ? "border-green-500/30 text-green-400" : "border-yellow-500/30 text-yellow-400"}`}>
                              {funnel.status}
                            </Badge>
                            <Button variant="ghost" size="icon" className="h-7 w-7"
                              onClick={() => deleteFunnel.mutate({ websiteId: id, funnelId: funnel.id }, { onSuccess: () => funnelsQuery.refetch() })}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                        <div className="p-4">
                          <FunnelCanvas funnel={funnel} websiteId={id} onUpdate={() => funnelsQuery.refetch()} />
                        </div>
                        <div className="px-4 pb-3 flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{funnel.steps?.length ?? 0} steps</span>
                          <span>{funnel.totalVisitors} visitors</span>
                          <span>{funnel.totalConversions} conversions</span>
                          {funnel.totalVisitors > 0 && (
                            <span>{Math.round((funnel.totalConversions / funnel.totalVisitors) * 100)}% conversion</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SEO TAB */}
            {tab === "seo" && (
              <div className="space-y-6 bg-card border border-border rounded-xl p-6">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <Search className="w-4 h-4 text-primary" />Global SEO Settings
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {[
                    { label: "Default Meta Title", placeholder: `${website.name} — Homepage` },
                    { label: "Default Meta Description", placeholder: "Describe your website in 160 characters..." },
                    { label: "Primary Keywords", placeholder: "keyword1, keyword2, keyword3" },
                    { label: "Google Analytics ID", placeholder: "G-XXXXXXXXXX" },
                    { label: "Facebook Pixel ID", placeholder: "XXXXXXXXXXXXXXX" },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{f.label}</label>
                      <Input placeholder={f.placeholder} className="bg-background" />
                    </div>
                  ))}
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Default OG Image URL</label>
                    <Input placeholder="https://..." className="bg-background" />
                  </div>
                </div>
                <div className="flex gap-3 items-center text-xs text-muted-foreground p-3 bg-primary/5 rounded-lg border border-primary/10">
                  <CheckCircle className="w-4 h-4 text-primary shrink-0" />
                  Per-page SEO settings are available in the page builder editor.
                </div>
                <Button size="sm">Save SEO Settings</Button>
              </div>
            )}

            {/* DESIGN TAB */}
            {tab === "design" && (
              <div className="space-y-6 bg-card border border-border rounded-xl p-6">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-primary" />Global Design System
                </h3>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-foreground">Brand Colors</h4>
                    {[
                      { label: "Primary Color", key: "primaryColor", value: website.primaryColor ?? "#7c3aed" },
                      { label: "Accent Color", key: "accentColor", value: website.accentColor ?? "#10b981" },
                    ].map((c) => (
                      <div key={c.key}>
                        <label className="text-xs text-muted-foreground mb-1.5 block">{c.label}</label>
                        <div className="flex items-center gap-2">
                          <input type="color" defaultValue={c.value}
                            className="w-10 h-9 rounded cursor-pointer border border-input bg-background p-1" />
                          <Input defaultValue={c.value} className="bg-background font-mono text-sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-foreground">Typography</h4>
                    {[
                      { label: "Heading Font", value: website.fontHeading ?? "Inter" },
                      { label: "Body Font", value: website.fontBody ?? "Inter" },
                    ].map((f) => (
                      <div key={f.label}>
                        <label className="text-xs text-muted-foreground mb-1.5 block">{f.label}</label>
                        <Select defaultValue={f.value}>
                          <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["Inter", "Roboto", "Open Sans", "Montserrat", "Playfair Display", "Merriweather", "Lato"].map(font => (
                              <SelectItem key={font} value={font}>{font}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Border Radius</label>
                      <Select defaultValue="md">
                        <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {[{ v: "none", l: "None (0px)" }, { v: "sm", l: "Small (4px)" }, { v: "md", l: "Medium (8px)" }, { v: "lg", l: "Large (16px)" }, { v: "full", l: "Full (999px)" }].map(o => (
                            <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <Button size="sm" onClick={() => updateWebsite.mutate({ id, data: { primaryColor: website.primaryColor, accentColor: website.accentColor, fontHeading: website.fontHeading, fontBody: website.fontBody } })}>
                  Save Design System
                </Button>
              </div>
            )}

            {/* SETTINGS TAB */}
            {tab === "settings" && (
              <div className="space-y-6 bg-card border border-border rounded-xl p-6">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <Settings className="w-4 h-4 text-primary" />Website Settings
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { label: "Website Name", value: website.name, placeholder: "My Website" },
                    { label: "Slug", value: website.slug, placeholder: "my-website" },
                    { label: "Custom Domain", value: website.customDomain ?? "", placeholder: "www.mysite.com" },
                    { label: "Subdomain", value: website.subdomain ?? "", placeholder: "app" },
                    { label: "Logo URL", value: website.logoUrl ?? "", placeholder: "https://..." },
                    { label: "Favicon URL", value: website.faviconUrl ?? "", placeholder: "https://.../favicon.ico" },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{f.label}</label>
                      <Input defaultValue={f.value} placeholder={f.placeholder} className="bg-background" />
                    </div>
                  ))}
                </div>
                <div className="pt-4 border-t border-border space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Danger Zone</h4>
                  <div className="flex items-center justify-between p-3 border border-destructive/30 rounded-xl">
                    <div>
                      <p className="text-sm font-medium text-foreground">Archive Website</p>
                      <p className="text-xs text-muted-foreground">Take the website offline without deleting it</p>
                    </div>
                    <Button variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10">Archive</Button>
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
