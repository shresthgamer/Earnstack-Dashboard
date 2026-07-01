import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  MessageSquare,
  TrendingUp,
  Plus,
  Search,
  LayoutGrid,
  List,
  Globe,
  Lock,
  CreditCard,
  UserCheck,
  MoreHorizontal,
  Edit,
  Trash2,
  Settings,
  Activity,
  Star,
  Zap,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  useGetCommunityDashboardStats,
  useListCommunities,
  useCreateCommunity,
  useDeleteCommunity,
} from "@workspace/api-client-react";

const PRIVACY_ICONS = {
  public: Globe,
  private: Lock,
  paid: CreditCard,
  invite_only: UserCheck,
};

const PRIVACY_LABELS = {
  public: "Public",
  private: "Private",
  paid: "Paid",
  invite_only: "Invite Only",
};

const PRIVACY_COLORS = {
  public: "text-green-400",
  private: "text-yellow-400",
  paid: "text-blue-400",
  invite_only: "text-purple-400",
};

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
        <div className={`p-2 rounded-lg bg-primary/10`}>
          <Icon className={`w-4 h-4 ${color}`} />
        </div>
      </div>
      <div>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </div>
    </motion.div>
  );
}

function CreateCommunityModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { toast } = useToast();
  const createMutation = useCreateCommunity();
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    category: "",
    privacy: "public" as "public" | "private" | "paid" | "invite_only",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.slug) return;
    createMutation.mutate(
      { data: form },
      {
        onSuccess: () => {
          toast({ title: "Community created!" });
          onCreated();
          onClose();
          setForm({ name: "", slug: "", description: "", category: "", privacy: "public" });
        },
        onError: (err: any) => {
          toast({
            title: "Error",
            description: err?.message ?? "Failed to create community",
            variant: "destructive",
          });
        },
      }
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
      >
        <h2 className="text-xl font-bold text-foreground mb-5">
          Create Community
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Community Name *
            </label>
            <Input
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({
                  ...f,
                  name,
                  slug: f.slug || name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
                }));
              }}
              placeholder="e.g. Design Creators"
              className="bg-background"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Slug *
            </label>
            <Input
              value={form.slug}
              onChange={(e) =>
                setForm((f) => ({ ...f, slug: e.target.value }))
              }
              placeholder="design-creators"
              className="bg-background font-mono text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="What is this community about?"
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Category
            </label>
            <Input
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value }))
              }
              placeholder="e.g. Design, Marketing, Dev"
              className="bg-background"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Privacy
            </label>
            <Select
              value={form.privacy}
              onValueChange={(v) =>
                setForm((f) => ({
                  ...f,
                  privacy: v as typeof form.privacy,
                }))
              }
            >
              <SelectTrigger className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">🌐 Public</SelectItem>
                <SelectItem value="private">🔒 Private</SelectItem>
                <SelectItem value="paid">💳 Paid Access</SelectItem>
                <SelectItem value="invite_only">✉️ Invite Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Creating…" : "Create Community"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function CommunityCard({
  community,
  view,
  onDeleted,
}: {
  community: any;
  view: "grid" | "list";
  onDeleted: () => void;
}) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const deleteMutation = useDeleteCommunity();
  const PrivacyIcon =
    PRIVACY_ICONS[community.privacy as keyof typeof PRIVACY_ICONS] ?? Globe;

  const handleDelete = () => {
    deleteMutation.mutate(
      { communityId: community.id },
      {
        onSuccess: () => {
          toast({ title: "Community deleted" });
          onDeleted();
        },
        onError: () =>
          toast({
            title: "Error",
            description: "Failed to delete",
            variant: "destructive",
          }),
      }
    );
  };

  if (view === "list") {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-card border border-border rounded-xl px-5 py-4 flex items-center gap-4 hover:border-primary/30 transition-colors cursor-pointer group"
        onClick={() => navigate(`/community/${community.id}`)}
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center text-xl shrink-0">
          {community.logoUrl ? (
            <img
              src={community.logoUrl}
              alt={community.name}
              className="w-full h-full object-cover rounded-xl"
            />
          ) : (
            "🏘️"
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground truncate">
              {community.name}
            </span>
            <Badge
              variant="outline"
              className="text-[10px] shrink-0 hidden sm:flex"
            >
              {community.status}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
            <span className="flex items-center gap-1">
              <PrivacyIcon
                className={`w-3 h-3 ${
                  PRIVACY_COLORS[
                    community.privacy as keyof typeof PRIVACY_COLORS
                  ]
                }`}
              />
              {PRIVACY_LABELS[community.privacy as keyof typeof PRIVACY_LABELS]}
            </span>
            {community.category && <span>· {community.category}</span>}
          </div>
        </div>
        <div className="flex items-center gap-6 text-sm text-muted-foreground shrink-0">
          <div className="text-center hidden sm:block">
            <div className="font-semibold text-foreground">
              {community.totalMembers}
            </div>
            <div className="text-[10px]">members</div>
          </div>
          <div className="text-center hidden md:block">
            <div className="font-semibold text-foreground">
              {community.totalPosts}
            </div>
            <div className="text-[10px]">posts</div>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/community/${community.id}`);
              }}
            >
              <Settings className="w-4 h-4 mr-2" />
              Manage
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-colors cursor-pointer group flex flex-col"
      onClick={() => navigate(`/community/${community.id}`)}
    >
      <div className="h-24 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent relative">
        {community.coverImageUrl && (
          <img
            src={community.coverImageUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="bg-black/40 hover:bg-black/60 h-7 w-7"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/community/${community.id}`);
                }}
              >
                <Settings className="w-4 h-4 mr-2" />
                Manage
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete();
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="absolute -bottom-5 left-4 w-10 h-10 rounded-xl bg-card border-2 border-card flex items-center justify-center text-xl">
          {community.logoUrl ? (
            <img
              src={community.logoUrl}
              alt=""
              className="w-full h-full object-cover rounded-xl"
            />
          ) : (
            "🏘️"
          )}
        </div>
      </div>
      <div className="p-4 pt-7 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-foreground leading-tight line-clamp-1">
            {community.name}
          </h3>
          <Badge
            variant="outline"
            className={`text-[10px] shrink-0 ${
              community.status === "active"
                ? "border-green-500/40 text-green-400"
                : "border-muted"
            }`}
          >
            {community.status}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5 text-xs mb-2">
          <PrivacyIcon
            className={`w-3 h-3 ${
              PRIVACY_COLORS[community.privacy as keyof typeof PRIVACY_COLORS]
            }`}
          />
          <span className="text-muted-foreground">
            {PRIVACY_LABELS[community.privacy as keyof typeof PRIVACY_LABELS]}
          </span>
          {community.category && (
            <>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">{community.category}</span>
            </>
          )}
        </div>
        {community.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 flex-1 mb-3">
            {community.description}
          </p>
        )}
        <div className="flex items-center gap-4 pt-3 border-t border-border mt-auto">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="w-3.5 h-3.5" />
            <span className="font-medium text-foreground">
              {community.totalMembers}
            </span>
            <span>members</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="font-medium text-foreground">
              {community.totalPosts}
            </span>
            <span>posts</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function CommunityDashboard() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showCreate, setShowCreate] = useState(false);

  const statsQuery = useGetCommunityDashboardStats();
  const communitiesQuery = useListCommunities({ status, search, limit: 50 });

  const stats = statsQuery.data;
  const communities: any[] = communitiesQuery.data?.data ?? [];

  const statCards = [
    {
      label: "Total Communities",
      value: stats?.totalCommunities ?? 0,
      icon: Users,
      color: "text-primary",
      sub: `${stats?.activeCommunities ?? 0} active`,
    },
    {
      label: "Total Members",
      value: (stats?.totalMembers ?? 0).toLocaleString(),
      icon: UserCheck,
      color: "text-blue-400",
      sub: `+${stats?.newMembersToday ?? 0} today`,
    },
    {
      label: "Total Posts",
      value: (stats?.totalPosts ?? 0).toLocaleString(),
      icon: MessageSquare,
      color: "text-purple-400",
      sub: `${stats?.postsToday ?? 0} today`,
    },
    {
      label: "Engagement Rate",
      value: `${stats?.engagementRate ?? 0}%`,
      icon: TrendingUp,
      color: "text-green-400",
    },
  ];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Community</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Build and manage your communities
              </p>
            </div>
          </div>
          <Button
            onClick={() => setShowCreate(true)}
            className="gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Community
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <StatCard {...s} />
            </motion.div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-9 bg-card"
              placeholder="Search communities…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36 bg-card">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center border border-border rounded-md overflow-hidden">
            <button
              onClick={() => setView("grid")}
              className={`px-3 py-2 transition-colors ${
                view === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-3 py-2 transition-colors ${
                view === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Community list */}
        <AnimatePresence mode="wait">
          {communitiesQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-card border border-border rounded-xl h-48 animate-pulse"
                />
              ))}
            </div>
          ) : communities.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="border border-dashed border-border rounded-2xl p-16 text-center"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Users className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No communities yet
              </h3>
              <p className="text-muted-foreground text-sm mb-6">
                Create your first community and start building your audience.
              </p>
              <Button onClick={() => setShowCreate(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Create Your First Community
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="list"
              className={
                view === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                  : "space-y-2"
              }
            >
              {communities.map((c) => (
                <CommunityCard
                  key={c.id}
                  community={c}
                  view={view}
                  onDeleted={() => communitiesQuery.refetch()}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CreateCommunityModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          communitiesQuery.refetch();
          statsQuery.refetch();
        }}
      />
    </AppLayout>
  );
}
