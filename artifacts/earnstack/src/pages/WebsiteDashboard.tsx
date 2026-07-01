import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Globe, Plus, Search, LayoutGrid, List, MoreHorizontal,
  Trash2, Settings, ExternalLink, Eye, Zap, BarChart3,
  FileText, Rocket, Edit3, Copy, Archive, TrendingUp,
  Star, Monitor,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import {
  useWebsiteStats, useListWebsites, useCreateWebsite,
  useDeleteWebsite, usePublishWebsite,
} from "@/lib/website-api";

const INDUSTRIES = [
  "Agency", "SaaS", "Coaching", "Consulting", "E-commerce",
  "Restaurant", "Gym", "Real Estate", "Education", "Portfolio",
  "Medical", "Freelancer", "Other",
];

const STATUS_COLORS: Record<string, string> = {
  draft: "border-yellow-500/40 text-yellow-400",
  published: "border-green-500/40 text-green-400",
  archived: "border-muted text-muted-foreground",
};

function StatCard({ label, value, icon: Icon, color, sub }: {
  label: string; value: string | number; icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <div className="p-2 rounded-lg bg-primary/10"><Icon className={`w-4 h-4 ${color}`} /></div>
      </div>
      <div>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function CreateWebsiteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const createMutation = useCreateWebsite();
  const [, navigate] = useLocation();
  const [form, setForm] = useState({
    name: "", slug: "", description: "", industry: "",
    primaryColor: "#7c3aed", accentColor: "#10b981",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.slug) return;
    createMutation.mutate(form, {
      onSuccess: (website) => {
        toast({ title: "Website created!" });
        onClose();
        navigate(`/websites/${website.id}`);
      },
      onError: (err: any) => toast({ title: err.message ?? "Failed", variant: "destructive" }),
    });
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative bg-card border border-border rounded-2xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-primary/10"><Globe className="w-5 h-5 text-primary" /></div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Create Website</h2>
            <p className="text-xs text-muted-foreground">Build and launch your new website</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Website Name *</label>
            <Input value={form.name} onChange={(e) => {
              const name = e.target.value;
              setForm(f => ({ ...f, name, slug: f.slug || name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") }));
            }} placeholder="My Awesome Website" className="bg-background" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">URL Slug *</label>
            <div className="flex items-center gap-0 rounded-md border border-input overflow-hidden bg-background">
              <span className="px-3 py-2 text-xs text-muted-foreground bg-muted border-r border-border font-mono">earnstack.io/</span>
              <Input value={form.slug} onChange={(e) => setForm(f => ({ ...f, slug: e.target.value }))}
                placeholder="my-website" className="border-0 bg-transparent font-mono text-sm rounded-none" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Industry</label>
            <Select value={form.industry} onValueChange={(v) => setForm(f => ({ ...f, industry: v }))}>
              <SelectTrigger className="bg-background"><SelectValue placeholder="Select industry" /></SelectTrigger>
              <SelectContent>
                {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Description</label>
            <textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="What is this website about?" rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Primary Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.primaryColor} onChange={(e) => setForm(f => ({ ...f, primaryColor: e.target.value }))}
                  className="w-10 h-9 rounded cursor-pointer border border-input bg-background p-1" />
                <Input value={form.primaryColor} onChange={(e) => setForm(f => ({ ...f, primaryColor: e.target.value }))}
                  className="bg-background font-mono text-sm" />
              </div>
            </div>
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Accent Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.accentColor} onChange={(e) => setForm(f => ({ ...f, accentColor: e.target.value }))}
                  className="w-10 h-9 rounded cursor-pointer border border-input bg-background p-1" />
                <Input value={form.accentColor} onChange={(e) => setForm(f => ({ ...f, accentColor: e.target.value }))}
                  className="bg-background font-mono text-sm" />
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create Website"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function WebsiteCard({ website, view, onRefresh }: { website: any; view: "grid" | "list"; onRefresh: () => void }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const deleteMutation = useDeleteWebsite();
  const publishMutation = usePublishWebsite();

  const handleDelete = () => {
    deleteMutation.mutate(website.id, {
      onSuccess: () => { toast({ title: "Website deleted" }); onRefresh(); },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
    });
  };

  const handlePublish = () => {
    publishMutation.mutate(website.id, {
      onSuccess: () => { toast({ title: "Website published!" }); onRefresh(); },
      onError: () => toast({ title: "Failed to publish", variant: "destructive" }),
    });
  };

  const primaryColor = website.primaryColor ?? "#7c3aed";

  if (view === "list") {
    return (
      <motion.div layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
        className="bg-card border border-border rounded-xl px-5 py-4 flex items-center gap-4 hover:border-primary/30 transition-colors cursor-pointer group"
        onClick={() => navigate(`/websites/${website.id}`)}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${primaryColor}22`, border: `1.5px solid ${primaryColor}44` }}>
          <Globe className="w-5 h-5" style={{ color: primaryColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground truncate">{website.name}</span>
            <Badge variant="outline" className={`text-[10px] shrink-0 ${STATUS_COLORS[website.status]}`}>{website.status}</Badge>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5 truncate">
            {website.industry && `${website.industry} · `}earnstack.io/{website.slug}
          </div>
        </div>
        <div className="flex items-center gap-6 text-sm text-muted-foreground shrink-0">
          <div className="text-center hidden sm:block">
            <div className="font-semibold text-foreground">{website.totalPages}</div>
            <div className="text-[10px]">pages</div>
          </div>
          <div className="text-center hidden md:block">
            <div className="font-semibold text-foreground">{website.totalVisitors.toLocaleString()}</div>
            <div className="text-[10px]">visitors</div>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 shrink-0"
              onClick={(e) => e.stopPropagation()}>
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/websites/${website.id}/builder`); }}>
              <Edit3 className="w-4 h-4 mr-2" />Edit Pages
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/websites/${website.id}`); }}>
              <Settings className="w-4 h-4 mr-2" />Settings
            </DropdownMenuItem>
            {website.status !== "published" && (
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handlePublish(); }}>
                <Rocket className="w-4 h-4 mr-2" />Publish
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(); }}>
              <Trash2 className="w-4 h-4 mr-2" />Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </motion.div>
    );
  }

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-colors cursor-pointer group flex flex-col"
      onClick={() => navigate(`/websites/${website.id}`)}>
      {/* Preview thumbnail */}
      <div className="h-36 relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${primaryColor}22, ${primaryColor}08)` }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <Monitor className="w-12 h-12 opacity-10" style={{ color: primaryColor }} />
        </div>
        {/* Fake browser chrome */}
        <div className="absolute top-0 left-0 right-0 h-6 bg-black/20 flex items-center px-2 gap-1">
          <div className="w-2 h-2 rounded-full bg-red-400/60" />
          <div className="w-2 h-2 rounded-full bg-yellow-400/60" />
          <div className="w-2 h-2 rounded-full bg-green-400/60" />
          <div className="flex-1 mx-2 h-3 rounded-sm bg-black/20 text-[8px] flex items-center justify-center text-white/40">
            earnstack.io/{website.slug}
          </div>
        </div>
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1.5">
          <Button variant="ghost" size="icon" className="bg-black/40 hover:bg-black/60 h-7 w-7"
            onClick={(e) => { e.stopPropagation(); navigate(`/websites/${website.id}/builder`); }}>
            <Edit3 className="w-3.5 h-3.5" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="bg-black/40 hover:bg-black/60 h-7 w-7"
                onClick={(e) => e.stopPropagation()}>
                <MoreHorizontal className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/websites/${website.id}`); }}>
                <Settings className="w-4 h-4 mr-2" />Settings
              </DropdownMenuItem>
              {website.status !== "published" && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handlePublish(); }}>
                  <Rocket className="w-4 h-4 mr-2" />Publish
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(); }}>
                <Trash2 className="w-4 h-4 mr-2" />Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {/* Color bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1" style={{ backgroundColor: primaryColor }} />
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-foreground leading-tight line-clamp-1">{website.name}</h3>
          <Badge variant="outline" className={`text-[10px] shrink-0 ${STATUS_COLORS[website.status]}`}>{website.status}</Badge>
        </div>
        {website.industry && <p className="text-xs text-muted-foreground mb-2">{website.industry}</p>}
        {website.description && <p className="text-xs text-muted-foreground line-clamp-2 flex-1 mb-3">{website.description}</p>}
        <div className="flex items-center gap-4 pt-3 border-t border-border mt-auto">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileText className="w-3.5 h-3.5" />
            <span className="font-medium text-foreground">{website.totalPages}</span>
            <span>pages</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Eye className="w-3.5 h-3.5" />
            <span className="font-medium text-foreground">{website.totalVisitors.toLocaleString()}</span>
            <span>visitors</span>
          </div>
          <Button size="sm" className="ml-auto h-7 text-xs gap-1.5 px-3"
            onClick={(e) => { e.stopPropagation(); navigate(`/websites/${website.id}/builder`); }}>
            <Edit3 className="w-3 h-3" />Edit
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

export function WebsiteDashboard() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showCreate, setShowCreate] = useState(false);

  const statsQuery = useWebsiteStats();
  const websitesQuery = useListWebsites({ status, search });

  const stats = statsQuery.data;
  const websites: any[] = websitesQuery.data?.data ?? [];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
              <Globe className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Websites</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Build and manage your websites & funnels</p>
            </div>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2 shrink-0">
            <Plus className="w-4 h-4" />New Website
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Websites", value: stats?.totalWebsites ?? 0, icon: Globe, color: "text-primary", sub: `${stats?.publishedWebsites ?? 0} published` },
            { label: "Total Pages", value: stats?.totalPages ?? 0, icon: FileText, color: "text-blue-400" },
            { label: "Total Visitors", value: (stats?.totalVisitors ?? 0).toLocaleString(), icon: Eye, color: "text-purple-400" },
            { label: "Conversion Rate", value: "—", icon: TrendingUp, color: "text-green-400" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <StatCard {...s} />
            </motion.div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-9 bg-card" placeholder="Search websites…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36 bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center border border-border rounded-md overflow-hidden">
            {(["grid", "list"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-2 transition-colors ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {v === "grid" ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>

        {/* Website list */}
        <AnimatePresence mode="wait">
          {websitesQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="bg-card border border-border rounded-xl h-56 animate-pulse" />)}
            </div>
          ) : websites.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="border border-dashed border-border rounded-2xl p-16 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Globe className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No websites yet</h3>
              <p className="text-muted-foreground text-sm mb-6">Create your first website and start building your online presence.</p>
              <Button onClick={() => setShowCreate(true)} className="gap-2">
                <Plus className="w-4 h-4" />Create Your First Website
              </Button>
            </motion.div>
          ) : (
            <motion.div key="list"
              className={view === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-2"}>
              {websites.map((w) => (
                <WebsiteCard key={w.id} website={w} view={view} onRefresh={() => websitesQuery.refetch()} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CreateWebsiteModal open={showCreate} onClose={() => setShowCreate(false)} />
    </AppLayout>
  );
}
