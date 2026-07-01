import { useState } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useListMembers,
  useListPlans,
  useCreateMember,
  useUpdateMember,
  useDeleteMember,
} from "@/lib/membership-api";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Search, Filter, Plus, MoreVertical, UserCheck,
  UserX, Pause, Play, Trash2, Mail, Calendar,
  Crown, ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const STATUS_STYLES: Record<string, string> = {
  active:    "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  trial:     "bg-blue-500/15 text-blue-400 border-blue-500/20",
  expired:   "bg-rose-500/15 text-rose-400 border-rose-500/20",
  cancelled: "bg-slate-500/15 text-slate-400 border-slate-500/20",
  paused:    "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  suspended: "bg-orange-500/15 text-orange-400 border-orange-500/20",
};

function EnrollModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const { data: plansData } = useListPlans();
  const create = useCreateMember();
  const plans = plansData?.plans ?? [];

  const [form, setForm] = useState({
    planId: "",
    memberName: "",
    memberEmail: "",
    billingCycle: "monthly",
    amount: "",
    notes: "",
  });

  const set = (k: string) => (v: any) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.planId || !form.memberEmail || !form.memberName) {
      toast({ title: "Plan, name and email are required", variant: "destructive" });
      return;
    }
    try {
      await create.mutateAsync(form);
      toast({ title: "Member enrolled successfully" });
      onClose();
      setForm({ planId: "", memberName: "", memberEmail: "", billingCycle: "monthly", amount: "", notes: "" });
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Enroll New Member</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Plan *</Label>
            <Select value={form.planId} onValueChange={set("planId")}>
              <SelectTrigger><SelectValue placeholder="Select a plan" /></SelectTrigger>
              <SelectContent>
                {plans.map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input placeholder="Jane Doe" value={form.memberName} onChange={(e) => set("memberName")(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email *</Label>
              <Input type="email" placeholder="jane@example.com" value={form.memberEmail} onChange={(e) => set("memberEmail")(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Billing Cycle</Label>
              <Select value={form.billingCycle} onValueChange={set("billingCycle")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                  <SelectItem value="lifetime">Lifetime</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Amount ($)</Label>
              <Input type="number" placeholder="0.00" value={form.amount} onChange={(e) => set("amount")(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea placeholder="Internal notes…" value={form.notes} onChange={(e) => set("notes")(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={create.isPending}>Enroll Member</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MemberMembers() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [enrollOpen, setEnrollOpen] = useState(false);

  const { data, isLoading } = useListMembers({
    status: status === "all" ? undefined : status,
    search: search || undefined,
  });
  const update = useUpdateMember();
  const del = useDeleteMember();

  const members = data?.members ?? [];

  const handleAction = async (id: string, action: string) => {
    const statusMap: Record<string, string> = {
      activate: "active",
      suspend: "suspended",
      pause: "paused",
      resume: "active",
      cancel: "cancelled",
    };
    const labelMap: Record<string, string> = {
      activate: "Member activated",
      suspend: "Member suspended",
      pause: "Member paused",
      resume: "Member resumed",
      cancel: "Member cancelled",
    };
    if (action === "delete") {
      await del.mutateAsync(id);
      toast({ title: "Member removed" });
      return;
    }
    const newStatus = statusMap[action];
    if (newStatus) {
      await update.mutateAsync({ id, status: newStatus });
      toast({ title: labelMap[action] ?? `Member ${action}d` });
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Back */}
        <Link href="/memberships">
          <Button variant="ghost" size="sm" className="gap-2 -ml-2 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4" /> Back to Memberships
          </Button>
        </Link>

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Members</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {members.length} member{members.length !== 1 ? "s" : ""}
              {status !== "all" ? ` · ${status}` : ""}
            </p>
          </div>
          <Button className="gap-2" onClick={() => setEnrollOpen(true)}>
            <Plus className="w-4 h-4" /> Enroll Member
          </Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36">
              <Filter className="w-3.5 h-3.5 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[2fr_1.5fr_1fr_1fr_auto] gap-4 px-5 py-3 border-b border-border bg-muted/30 text-xs font-medium text-muted-foreground">
            <span>Member</span>
            <span>Plan</span>
            <span>Status</span>
            <span>Renewal</span>
            <span />
          </div>

          {/* Rows */}
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="grid grid-cols-[2fr_1.5fr_1fr_1fr_auto] gap-4 px-5 py-4 border-b border-border items-center">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-8 h-8 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="w-6 h-6 rounded" />
              </div>
            ))
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Users className="w-12 h-12 text-muted-foreground/20 mb-4" />
              <h3 className="font-semibold mb-1">No members found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search || status !== "all" ? "Try adjusting your filters" : "Enroll your first member to get started"}
              </p>
              {!search && status === "all" && (
                <Button className="gap-2" onClick={() => setEnrollOpen(true)}>
                  <Plus className="w-4 h-4" /> Enroll Member
                </Button>
              )}
            </div>
          ) : (
            <AnimatePresence>
              {members.map((m: any, i: number) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="grid grid-cols-[2fr_1.5fr_1fr_1fr_auto] gap-4 px-5 py-4 border-b border-border items-center hover:bg-muted/20 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                      {m.memberName?.charAt(0).toUpperCase() ?? "?"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{m.memberName}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 shrink-0" />
                        {m.memberEmail}
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm truncate flex items-center gap-1">
                      <Crown className="w-3 h-3 text-muted-foreground shrink-0" />
                      {m.planName ?? "—"}
                    </div>
                    {m.amount && (
                      <div className="text-xs text-muted-foreground">${Number(m.amount).toFixed(2)}/{m.billingCycle ?? "mo"}</div>
                    )}
                  </div>

                  <div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_STYLES[m.status] ?? STATUS_STYLES.expired}`}>
                      {m.status}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3 shrink-0" />
                    {m.renewalDate
                      ? new Date(m.renewalDate).toLocaleDateString()
                      : m.status === "lifetime" ? "Never" : "—"}
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreVertical className="w-3.5 h-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {m.status !== "active" && (
                        <DropdownMenuItem onClick={() => handleAction(m.id, "activate")}>
                          <UserCheck className="w-3.5 h-3.5 mr-2 text-emerald-400" /> Activate
                        </DropdownMenuItem>
                      )}
                      {m.status === "active" && (
                        <DropdownMenuItem onClick={() => handleAction(m.id, "pause")}>
                          <Pause className="w-3.5 h-3.5 mr-2 text-yellow-400" /> Pause
                        </DropdownMenuItem>
                      )}
                      {m.status === "paused" && (
                        <DropdownMenuItem onClick={() => handleAction(m.id, "resume")}>
                          <Play className="w-3.5 h-3.5 mr-2 text-emerald-400" /> Resume
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => handleAction(m.id, "suspend")}>
                        <UserX className="w-3.5 h-3.5 mr-2 text-orange-400" /> Suspend
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleAction(m.id, "cancel")}>
                        <UserX className="w-3.5 h-3.5 mr-2 text-rose-400" /> Cancel
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" onClick={() => handleAction(m.id, "delete")}>
                        <Trash2 className="w-3.5 h-3.5 mr-2" /> Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        <EnrollModal open={enrollOpen} onClose={() => setEnrollOpen(false)} />
      </div>
    </AppLayout>
  );
}
