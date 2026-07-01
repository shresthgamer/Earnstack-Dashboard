import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Users,
  MessageSquare,
  Calendar,
  BarChart3,
  Shield,
  Plus,
  Search,
  Globe,
  Lock,
  CreditCard,
  UserCheck,
  ThumbsUp,
  Heart,
  Flame,
  SmilePlus,
  PartyPopper,
  MoreHorizontal,
  Pin,
  Trash2,
  Edit,
  Send,
  ChevronDown,
  ChevronUp,
  Trophy,
  Star,
  Zap,
  Crown,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Video,
  MapPin,
  Clock,
  TrendingUp,
  Activity,
  Flag,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useToast } from "@/hooks/use-toast";
import {
  useGetCommunity,
  useListCommunityPosts,
  useCreatePost,
  useDeletePost,
  usePinPost,
  useAddReaction,
  useListComments,
  useCreateComment,
  useDeleteComment,
  useListCommunityMembers,
  useInviteMember,
  useUpdateMember,
  useRemoveMember,
  useListCommunityEvents,
  useCreateCommunityEvent,
  useRsvpEvent,
  useGetCommunityAnalytics,
  useListCommunityReports,
  useResolveReport,
  useGetCommunityLeaderboard,
} from "@workspace/api-client-react";

const TABS = [
  { id: "feed", label: "Feed", icon: MessageSquare },
  { id: "members", label: "Members", icon: Users },
  { id: "events", label: "Events", icon: Calendar },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "moderation", label: "Moderation", icon: Shield },
];

const POST_TYPES = [
  { value: "text", label: "Text", emoji: "✍️" },
  { value: "announcement", label: "Announcement", emoji: "📢" },
  { value: "poll", label: "Poll", emoji: "📊" },
  { value: "image", label: "Image", emoji: "🖼️" },
  { value: "video", label: "Video", emoji: "🎥" },
  { value: "file", label: "File", emoji: "📎" },
];

const REACTIONS = [
  { type: "like", icon: ThumbsUp, emoji: "👍", color: "text-blue-400" },
  { type: "love", icon: Heart, emoji: "❤️", color: "text-red-400" },
  { type: "fire", icon: Flame, emoji: "🔥", color: "text-orange-400" },
  { type: "clap", icon: SmilePlus, emoji: "👏", color: "text-yellow-400" },
  { type: "celebrate", icon: PartyPopper, emoji: "🎉", color: "text-purple-400" },
];

const ROLE_ICONS: Record<string, React.ElementType> = {
  owner: Crown,
  admin: Star,
  moderator: Shield,
  member: Users,
};
const ROLE_COLORS: Record<string, string> = {
  owner: "text-yellow-400",
  admin: "text-blue-400",
  moderator: "text-purple-400",
  member: "text-muted-foreground",
};

/* ────────── Post Composer ────────── */
function PostComposer({
  communityId,
  onPosted,
}: {
  communityId: string;
  onPosted: () => void;
}) {
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState("text");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const createPost = useCreatePost();

  const handleSubmit = () => {
    if (!content.trim()) return;
    const data: any = {
      authorEmail: "creator@earnstack.io",
      authorName: "You",
      postType,
      content: content.trim(),
    };
    if (postType === "poll") {
      data.pollOptions = pollOptions
        .filter((o) => o.trim())
        .map((o) => ({ option: o, votes: 0 }));
    }
    createPost.mutate(
      { communityId, data },
      {
        onSuccess: () => {
          setContent("");
          setPollOptions(["", ""]);
          setPostType("text");
          onPosted();
        },
        onError: () =>
          toast({
            title: "Failed to post",
            variant: "destructive",
          }),
      }
    );
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex gap-2 flex-wrap">
        {POST_TYPES.map((t) => (
          <button
            key={t.value}
            onClick={() => setPostType(t.value)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              postType === t.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/30"
            }`}
          >
            {t.emoji} {t.label}
          </button>
        ))}
      </div>

      {postType === "announcement" && (
        <div className="flex items-center gap-2 text-xs text-yellow-400 bg-yellow-400/10 rounded-lg px-3 py-2">
          <AlertTriangle className="w-3.5 h-3.5" />
          This will be highlighted as an announcement to all members
        </div>
      )}

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={
          postType === "announcement"
            ? "Share an important update…"
            : "What's on your mind?"
        }
        rows={3}
        className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm resize-none placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
      />

      {postType === "poll" && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">
            Poll Options
          </p>
          {pollOptions.map((opt, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={opt}
                onChange={(e) => {
                  const next = [...pollOptions];
                  next[i] = e.target.value;
                  setPollOptions(next);
                }}
                placeholder={`Option ${i + 1}`}
                className="bg-background text-sm h-8"
              />
              {pollOptions.length > 2 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={() =>
                    setPollOptions((o) => o.filter((_, j) => j !== i))
                  }
                >
                  <XCircle className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
          {pollOptions.length < 6 && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setPollOptions((o) => [...o, ""])}
            >
              <Plus className="w-3 h-3 mr-1" /> Add Option
            </Button>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={handleSubmit}
          disabled={!content.trim() || createPost.isPending}
          className="gap-2"
        >
          <Send className="w-3.5 h-3.5" />
          {createPost.isPending ? "Posting…" : "Post"}
        </Button>
      </div>
    </div>
  );
}

/* ────────── Comment Thread ────────── */
function CommentThread({
  communityId,
  postId,
  onClose,
}: {
  communityId: string;
  postId: string;
  onClose: () => void;
}) {
  const [reply, setReply] = useState("");
  const { toast } = useToast();
  const commentsQuery = useListComments(communityId, postId);
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();

  const handleSubmit = () => {
    if (!reply.trim()) return;
    createComment.mutate(
      {
        communityId,
        postId,
        data: { authorEmail: "creator@earnstack.io", authorName: "You", content: reply.trim() },
      },
      {
        onSuccess: () => {
          setReply("");
          commentsQuery.refetch();
        },
        onError: () =>
          toast({ title: "Failed to comment", variant: "destructive" }),
      }
    );
  };

  const comments: any[] = commentsQuery.data ?? [];
  const roots = comments.filter((c: any) => !c.parentId);
  const replies = comments.filter((c: any) => c.parentId);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="border-t border-border px-4 pt-4 pb-3 space-y-3 overflow-hidden"
    >
      {commentsQuery.isLoading ? (
        <div className="text-xs text-muted-foreground">Loading comments…</div>
      ) : (
        <div className="space-y-3">
          {roots.map((c: any) => {
            const nested = replies.filter((r: any) => r.parentId === c.id);
            return (
              <div key={c.id} className="space-y-2">
                <div className="flex gap-2.5 group">
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                    {(c.authorName ?? c.authorEmail)[0].toUpperCase()}
                  </div>
                  <div className="flex-1 bg-background rounded-xl px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {c.authorName ?? c.authorEmail}
                      </span>
                      <button
                        onClick={() =>
                          deleteComment.mutate(
                            { communityId, postId, commentId: c.id },
                            { onSuccess: () => commentsQuery.refetch() }
                          )
                        }
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.content}
                    </p>
                  </div>
                </div>
                {nested.map((r: any) => (
                  <div key={r.id} className="ml-9 flex gap-2.5">
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0">
                      {(r.authorName ?? r.authorEmail)[0].toUpperCase()}
                    </div>
                    <div className="flex-1 bg-background rounded-xl px-3 py-2">
                      <span className="text-xs font-semibold text-foreground">
                        {r.authorName ?? r.authorEmail}
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {r.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          {roots.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No comments yet. Be the first!
            </p>
          )}
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <Input
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Write a comment…"
          className="bg-background text-sm h-8"
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        />
        <Button
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={handleSubmit}
          disabled={!reply.trim() || createComment.isPending}
        >
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}

/* ────────── Post Card ────────── */
function PostCard({
  post,
  communityId,
  onDeleted,
  onRefresh,
}: {
  post: any;
  communityId: string;
  onDeleted: () => void;
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const [showComments, setShowComments] = useState(false);
  const pinPost = usePinPost();
  const deletePost = useDeletePost();
  const addReaction = useAddReaction();

  const handleReact = (reactionType: string) => {
    addReaction.mutate(
      {
        communityId,
        postId: post.id,
        data: { reactionType: reactionType as any, authorEmail: "creator@earnstack.io" },
      },
      { onSuccess: () => onRefresh() }
    );
  };

  const isAnnouncement = post.postType === "announcement";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-card border rounded-xl overflow-hidden ${
        post.isPinned
          ? "border-primary/40 ring-1 ring-primary/10"
          : isAnnouncement
          ? "border-yellow-500/30"
          : "border-border"
      }`}
    >
      {post.isPinned && (
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary bg-primary/5 px-4 py-1.5 border-b border-primary/10">
          <Pin className="w-3 h-3" /> Pinned
        </div>
      )}
      {isAnnouncement && !post.isPinned && (
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-yellow-400 bg-yellow-400/5 px-4 py-1.5 border-b border-yellow-500/10">
          <AlertTriangle className="w-3 h-3" /> Announcement
        </div>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
              {(post.authorName ?? post.authorEmail ?? "?")[0].toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">
                {post.authorName ?? post.authorEmail}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {new Date(post.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() =>
                  pinPost.mutate(
                    {
                      communityId,
                      postId: post.id,
                      data: { pinned: !post.isPinned },
                    },
                    { onSuccess: () => onRefresh() }
                  )
                }
              >
                <Pin className="w-4 h-4 mr-2" />
                {post.isPinned ? "Unpin" : "Pin Post"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() =>
                  deletePost.mutate(
                    { communityId, postId: post.id },
                    { onSuccess: () => onDeleted() }
                  )
                }
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Post
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <p className="mt-3 text-sm text-foreground whitespace-pre-wrap leading-relaxed">
          {post.content}
        </p>

        {/* Poll */}
        {post.postType === "poll" &&
          Array.isArray(post.pollOptions) &&
          post.pollOptions.length > 0 && (
            <div className="mt-3 space-y-2">
              {post.pollOptions.map((opt: any, i: number) => {
                const total = post.pollOptions.reduce(
                  (s: number, o: any) => s + o.votes,
                  0
                );
                const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                return (
                  <div
                    key={i}
                    className="relative rounded-lg border border-border overflow-hidden cursor-pointer hover:border-primary/40 transition-colors"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-primary/10 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative flex items-center justify-between px-3 py-2">
                      <span className="text-sm text-foreground">{opt.option}</span>
                      <span className="text-xs text-muted-foreground">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
              <p className="text-[11px] text-muted-foreground">
                {post.pollOptions.reduce(
                  (s: number, o: any) => s + o.votes,
                  0
                )}{" "}
                votes
              </p>
            </div>
          )}

        {/* Reactions & comments bar */}
        <div className="flex items-center gap-1 mt-4 pt-3 border-t border-border">
          <div className="flex items-center gap-0.5 mr-1">
            {REACTIONS.map((r) => (
              <button
                key={r.type}
                onClick={() => handleReact(r.type)}
                title={r.type}
                className="text-sm hover:scale-125 transition-transform px-1"
              >
                {r.emoji}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground ml-1">
            {post.likeCount > 0 && `${post.likeCount} reactions`}
          </span>
          <button
            className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setShowComments((v) => !v)}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {post.commentCount} comments
            {showComments ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showComments && (
          <CommentThread
            communityId={communityId}
            postId={post.id}
            onClose={() => setShowComments(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ────────── Feed Tab ────────── */
function FeedTab({ communityId }: { communityId: string }) {
  const [filter, setFilter] = useState("all");
  const postsQuery = useListCommunityPosts(communityId, {
    limit: 30,
    postType: filter === "all" ? undefined : (filter as any),
  });
  const posts: any[] = postsQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <PostComposer communityId={communityId} onPosted={() => postsQuery.refetch()} />
      <div className="flex gap-2 flex-wrap">
        {["all", "text", "announcement", "poll", "image", "video"].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all capitalize ${
              filter === t
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/30"
            }`}
          >
            {t === "all" ? "All Posts" : t}
          </button>
        ))}
      </div>
      {postsQuery.isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-xl h-40 animate-pulse"
            />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No posts yet. Start the conversation!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              communityId={communityId}
              onDeleted={() => postsQuery.refetch()}
              onRefresh={() => postsQuery.refetch()}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ────────── Members Tab ────────── */
function MembersTab({ communityId }: { communityId: string }) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [inviteEmail, setInviteEmail] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  const membersQuery = useListCommunityMembers(communityId, {
    search: search || undefined,
    role: (role === "all" ? undefined : role) as any,
  });
  const leaderboardQuery = useGetCommunityLeaderboard(communityId);
  const inviteMember = useInviteMember();
  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();

  const members = membersQuery.data?.data ?? [];
  const leaderboard = leaderboardQuery.data ?? [];

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    inviteMember.mutate(
      { communityId, data: { memberEmail: inviteEmail.trim() } },
      {
        onSuccess: () => {
          toast({ title: "Member invited!" });
          setInviteEmail("");
          setShowInvite(false);
          membersQuery.refetch();
        },
        onError: () =>
          toast({ title: "Failed to invite", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Leaderboard */}
      {leaderboard.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-400" />
            Points Leaderboard
          </h3>
          <div className="space-y-2">
            {leaderboard.slice(0, 5).map((entry: any, i: number) => (
              <div
                key={entry.memberId}
                className="flex items-center gap-3 py-1.5"
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    i === 0
                      ? "bg-yellow-400/20 text-yellow-400"
                      : i === 1
                      ? "bg-slate-400/20 text-slate-400"
                      : i === 2
                      ? "bg-orange-400/20 text-orange-400"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </div>
                <div className="flex-1 text-sm text-foreground">
                  {entry.memberName ?? entry.memberEmail}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Zap className="w-3 h-3 text-primary" />
                  {entry.points} pts
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Lv {entry.level}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9 bg-card"
            placeholder="Search members…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger className="w-36 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="owner">Owner</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="moderator">Moderator</SelectItem>
            <SelectItem value="member">Member</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          className="gap-2 shrink-0"
          onClick={() => setShowInvite(true)}
        >
          <Plus className="w-4 h-4" />
          Invite
        </Button>
      </div>

      {/* Invite panel */}
      <AnimatePresence>
        {showInvite && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-card border border-primary/30 rounded-xl p-4 flex gap-3"
          >
            <Input
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="member@email.com"
              className="bg-background"
              onKeyDown={(e) => e.key === "Enter" && handleInvite()}
            />
            <Button
              onClick={handleInvite}
              disabled={inviteMember.isPending}
              className="shrink-0"
            >
              {inviteMember.isPending ? "Inviting…" : "Invite"}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowInvite(false)}
            >
              <XCircle className="w-4 h-4" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Members list */}
      {membersQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-xl h-16 animate-pulse"
            />
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No members found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((m: any) => {
            const RoleIcon = ROLE_ICONS[m.role] ?? Users;
            return (
              <div
                key={m.id}
                className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-3 group"
              >
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                  {(m.memberName ?? m.memberEmail ?? "?")[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground truncate">
                      {m.memberName ?? m.memberEmail}
                    </span>
                    {m.isBanned && (
                      <Badge
                        variant="destructive"
                        className="text-[10px] py-0"
                      >
                        Banned
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <RoleIcon
                      className={`w-3 h-3 ${ROLE_COLORS[m.role]}`}
                    />
                    <span className="capitalize">{m.role}</span>
                    <span>·</span>
                    <Zap className="w-3 h-3 text-primary" />
                    <span>{m.points} pts</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {["admin", "moderator", "member"].map((r) => (
                        <DropdownMenuItem
                          key={r}
                          className="capitalize"
                          onClick={() =>
                            updateMember.mutate(
                              { communityId, memberId: m.id, data: { role: r as any } },
                              { onSuccess: () => membersQuery.refetch() }
                            )
                          }
                        >
                          Make {r}
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() =>
                          updateMember.mutate(
                            { communityId, memberId: m.id, data: { isBanned: !m.isBanned } },
                            { onSuccess: () => membersQuery.refetch() }
                          )
                        }
                      >
                        {m.isBanned ? "Unban" : "Ban"} Member
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() =>
                          removeMember.mutate(
                            { communityId, memberId: m.id },
                            { onSuccess: () => membersQuery.refetch() }
                          )
                        }
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ────────── Events Tab ────────── */
function EventsTab({ communityId }: { communityId: string }) {
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventType: "online" as "online" | "offline",
    location: "",
    meetingUrl: "",
    startTime: "",
    endTime: "",
    maxAttendees: "",
    isPublished: true,
  });

  const eventsQuery = useListCommunityEvents(communityId);
  const createEvent = useCreateCommunityEvent();
  const rsvpEvent = useRsvpEvent();

  const events: any[] = eventsQuery.data ?? [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.startTime) return;
    createEvent.mutate(
      {
        communityId,
        data: {
          title: form.title,
          description: form.description || null,
          eventType: form.eventType,
          location: form.location || null,
          meetingUrl: form.meetingUrl || null,
          startTime: form.startTime,
          endTime: form.endTime || null,
          maxAttendees: form.maxAttendees ? Number(form.maxAttendees) : null,
          isPublished: form.isPublished,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Event created!" });
          setShowCreate(false);
          setForm({
            title: "",
            description: "",
            eventType: "online",
            location: "",
            meetingUrl: "",
            startTime: "",
            endTime: "",
            maxAttendees: "",
            isPublished: true,
          });
          eventsQuery.refetch();
        },
        onError: () =>
          toast({ title: "Failed to create event", variant: "destructive" }),
      }
    );
  };

  const upcoming = events.filter(
    (e: any) => new Date(e.startTime) >= new Date()
  );
  const past = events.filter((e: any) => new Date(e.startTime) < new Date());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-semibold text-foreground">
          {upcoming.length} upcoming events
        </h3>
        <Button
          size="sm"
          className="gap-2"
          onClick={() => setShowCreate((v) => !v)}
        >
          <Plus className="w-4 h-4" />
          Create Event
        </Button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleCreate}
            className="bg-card border border-primary/30 rounded-xl p-5 space-y-4 overflow-hidden"
          >
            <h4 className="font-semibold text-foreground">New Event</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Title *
                </label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Event title"
                  className="bg-background"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Type
                </label>
                <Select
                  value={form.eventType}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, eventType: v as any }))
                  }
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">🌐 Online</SelectItem>
                    <SelectItem value="offline">📍 In Person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Max Attendees
                </label>
                <Input
                  type="number"
                  value={form.maxAttendees}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, maxAttendees: e.target.value }))
                  }
                  placeholder="Unlimited"
                  className="bg-background"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Start Time *
                </label>
                <Input
                  type="datetime-local"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startTime: e.target.value }))
                  }
                  className="bg-background"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  End Time
                </label>
                <Input
                  type="datetime-local"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endTime: e.target.value }))
                  }
                  className="bg-background"
                />
              </div>
              {form.eventType === "online" ? (
                <div className="sm:col-span-2">
                  <label className="text-xs text-muted-foreground mb-1 block">
                    Meeting URL
                  </label>
                  <Input
                    value={form.meetingUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, meetingUrl: e.target.value }))
                    }
                    placeholder="https://meet.google.com/..."
                    className="bg-background"
                  />
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <label className="text-xs text-muted-foreground mb-1 block">
                    Location
                  </label>
                  <Input
                    value={form.location}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, location: e.target.value }))
                    }
                    placeholder="123 Main St, City"
                    className="bg-background"
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="text-xs text-muted-foreground mb-1 block">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  rows={2}
                  placeholder="What's this event about?"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createEvent.isPending}>
                {createEvent.isPending ? "Creating…" : "Create Event"}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {eventsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-xl h-24 animate-pulse"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No events yet. Create one to get started!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {upcoming.length > 0 && (
            <>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Upcoming
              </p>
              {upcoming.map((ev: any) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  communityId={communityId}
                  onRsvp={() => eventsQuery.refetch()}
                />
              ))}
            </>
          )}
          {past.length > 0 && (
            <>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-4">
                Past
              </p>
              {past.map((ev: any) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  communityId={communityId}
                  onRsvp={() => eventsQuery.refetch()}
                  isPast
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function EventCard({
  event,
  communityId,
  onRsvp,
  isPast,
}: {
  event: any;
  communityId: string;
  onRsvp: () => void;
  isPast?: boolean;
}) {
  const { toast } = useToast();
  const rsvpEvent = useRsvpEvent();
  const startDate = new Date(event.startTime);

  const handleRsvp = () => {
    rsvpEvent.mutate(
      {
        communityId,
        eventId: event.id,
        data: { memberEmail: "creator@earnstack.io" },
      },
      {
        onSuccess: () => {
          toast({ title: "RSVP confirmed!" });
          onRsvp();
        },
        onError: () =>
          toast({ title: "Failed to RSVP", variant: "destructive" }),
      }
    );
  };

  return (
    <div
      className={`bg-card border rounded-xl p-4 flex gap-4 ${
        isPast ? "border-border opacity-60" : "border-border"
      }`}
    >
      <div className="w-14 h-14 rounded-xl bg-primary/10 flex flex-col items-center justify-center shrink-0 border border-primary/20">
        <span className="text-[10px] uppercase text-primary font-bold tracking-wider">
          {startDate.toLocaleDateString("en-US", { month: "short" })}
        </span>
        <span className="text-xl font-bold text-foreground leading-tight">
          {startDate.getDate()}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold text-foreground text-sm leading-tight">
            {event.title}
          </h4>
          <Badge
            variant="outline"
            className={`text-[10px] shrink-0 ${
              event.eventType === "online"
                ? "border-blue-500/40 text-blue-400"
                : "border-green-500/40 text-green-400"
            }`}
          >
            {event.eventType === "online" ? "🌐" : "📍"} {event.eventType}
          </Badge>
        </div>
        {event.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
            {event.description}
          </p>
        )}
        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {startDate.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {(event.location || event.meetingUrl) && (
            <span className="flex items-center gap-1">
              {event.eventType === "online" ? (
                <Video className="w-3 h-3" />
              ) : (
                <MapPin className="w-3 h-3" />
              )}
              {event.location ?? "Online"}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {event.rsvpCount}
            {event.maxAttendees ? ` / ${event.maxAttendees}` : ""} going
          </span>
        </div>
      </div>
      {!isPast && (
        <Button
          size="sm"
          variant="outline"
          className="shrink-0 self-center"
          onClick={handleRsvp}
          disabled={rsvpEvent.isPending}
        >
          RSVP
        </Button>
      )}
    </div>
  );
}

/* ────────── Analytics Tab ────────── */
function AnalyticsTab({ communityId }: { communityId: string }) {
  const [period, setPeriod] = useState("30d");
  const analyticsQuery = useGetCommunityAnalytics(communityId, { period: period as any });
  const data = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">Community Analytics</h3>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-28 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {analyticsQuery.isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-xl h-24 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Member Growth",
                value: `${data?.memberGrowth ?? 0}%`,
                icon: TrendingUp,
                color: "text-green-400",
              },
              {
                label: "Daily Active",
                value: data?.dailyActiveUsers ?? 0,
                icon: Activity,
                color: "text-blue-400",
              },
              {
                label: "Engagement",
                value: `${data?.engagementRate ?? 0}%`,
                icon: Zap,
                color: "text-purple-400",
              },
              {
                label: "Health Score",
                value: `${data?.healthScore ?? 0}`,
                icon: Star,
                color: "text-yellow-400",
              },
            ].map((m) => (
              <div
                key={m.label}
                className="bg-card border border-border rounded-xl p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <m.icon className={`w-4 h-4 ${m.color}`} />
                  <span className="text-xs text-muted-foreground">
                    {m.label}
                  </span>
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          {data?.chartData && data.chartData.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h4 className="text-sm font-medium text-foreground mb-4">
                Activity Over Time
              </h4>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={data.chartData}>
                  <defs>
                    <linearGradient
                      id="postsGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="membersGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#60a5fa"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="#60a5fa"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(d) =>
                      new Date(d).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    }
                  />
                  <YAxis
                    tick={{
                      fill: "hsl(var(--muted-foreground))",
                      fontSize: 11,
                    }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="posts"
                    stroke="hsl(var(--primary))"
                    fill="url(#postsGrad)"
                    strokeWidth={2}
                    name="Posts"
                  />
                  <Area
                    type="monotone"
                    dataKey="members"
                    stroke="#60a5fa"
                    fill="url(#membersGrad)"
                    strokeWidth={2}
                    name="New Members"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {(data?.topPosts?.length ?? 0) > 0 && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h4 className="text-sm font-medium text-foreground mb-4">
                Top Posts
              </h4>
              <div className="space-y-3">
                {data!.topPosts.map((p: any) => (
                  <div
                    key={p.id}
                    className="flex items-start gap-3 py-2 border-b border-border last:border-0"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground line-clamp-1">
                        {p.content}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          👍 {p.likeCount}
                        </span>
                        <span className="flex items-center gap-1">
                          💬 {p.commentCount}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ────────── Moderation Tab ────────── */
function ModerationTab({ communityId }: { communityId: string }) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("pending");
  const reportsQuery = useListCommunityReports(communityId, { status: statusFilter as any });
  const resolveReport = useResolveReport();
  const reports = reportsQuery.data ?? [];

  const handleResolve = (reportId: string, status: "resolved" | "dismissed") => {
    resolveReport.mutate(
      {
        communityId,
        reportId,
        data: { status, resolvedBy: "creator@earnstack.io" },
      },
      {
        onSuccess: () => {
          toast({
            title: status === "resolved" ? "Report resolved" : "Report dismissed",
          });
          reportsQuery.refetch();
        },
        onError: () =>
          toast({ title: "Action failed", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Moderation Queue
        </h3>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="dismissed">Dismissed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {reportsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-xl h-24 animate-pulse"
            />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No {statusFilter} reports</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r: any) => (
            <div
              key={r.id}
              className="bg-card border border-border rounded-xl p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Flag className="w-4 h-4 text-destructive shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-foreground capitalize">
                      {r.reason}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Reported by {r.reporterEmail} · {r.targetType}
                    </div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] shrink-0 ${
                    r.status === "pending"
                      ? "border-yellow-500/40 text-yellow-400"
                      : r.status === "resolved"
                      ? "border-green-500/40 text-green-400"
                      : "border-muted"
                  }`}
                >
                  {r.status}
                </Badge>
              </div>
              {r.description && (
                <p className="text-xs text-muted-foreground mt-2 ml-6">
                  {r.description}
                </p>
              )}
              {r.status === "pending" && (
                <div className="flex gap-2 mt-3 ml-6">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-green-400 border-green-500/30 hover:bg-green-500/10 h-7"
                    onClick={() => handleResolve(r.id, "resolved")}
                    disabled={resolveReport.isPending}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-muted-foreground h-7"
                    onClick={() => handleResolve(r.id, "dismissed")}
                    disabled={resolveReport.isPending}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Dismiss
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ────────── Main Page ────────── */
export function CommunityDetail({ id }: { id: string }) {
  const [, navigate] = useLocation();
  const [tab, setTab] = useState("feed");

  const communityQuery = useGetCommunity(id);
  const community = communityQuery.data;

  if (communityQuery.isLoading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-40 bg-card border border-border rounded-2xl" />
          <div className="h-64 bg-card border border-border rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (!community) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <p className="text-muted-foreground">Community not found</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate("/community")}
          >
            Back to Communities
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back */}
        <button
          onClick={() => navigate("/community")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          All Communities
        </button>

        {/* Community Header */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="h-32 bg-gradient-to-br from-primary/30 via-primary/10 to-transparent relative">
            {community.coverImageUrl && (
              <img
                src={community.coverImageUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
          </div>
          <div className="px-6 pb-6 -mt-6 relative">
            <div className="flex items-end gap-4">
              <div className="w-16 h-16 rounded-2xl bg-card border-4 border-card flex items-center justify-center text-3xl shadow-lg">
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
              <div className="flex-1 min-w-0 pb-1">
                <h1 className="text-xl font-bold text-foreground leading-tight">
                  {community.name}
                </h1>
                <div className="flex items-center gap-2 mt-0.5">
                  {community.category && (
                    <span className="text-xs text-muted-foreground">
                      {community.category}
                    </span>
                  )}
                  {community.tags?.slice(0, 3).map((tag: any) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="text-[10px] py-0"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm shrink-0 pb-1">
                <div className="text-center">
                  <div className="font-bold text-foreground">
                    {community.totalMembers}
                  </div>
                  <div className="text-xs text-muted-foreground">members</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-foreground">
                    {community.totalPosts}
                  </div>
                  <div className="text-xs text-muted-foreground">posts</div>
                </div>
              </div>
            </div>
            {community.description && (
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                {community.description}
              </p>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-card border border-border rounded-xl p-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center ${
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <t.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {tab === "feed" && <FeedTab communityId={id} />}
            {tab === "members" && <MembersTab communityId={id} />}
            {tab === "events" && <EventsTab communityId={id} />}
            {tab === "analytics" && <AnalyticsTab communityId={id} />}
            {tab === "moderation" && <ModerationTab communityId={id} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
