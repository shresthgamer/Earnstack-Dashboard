import { useState } from "react";
import { Link, useParams } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useListPlans,
  useCreatePlan,
  useUpdatePlan,
  useDeletePlan,
  usePlan,
  usePlanAccess,
  useCreateAccess,
  useDeleteAccess,
} from "@/lib/membership-api";
import { motion, AnimatePresence } from "framer-motion";
import {
  Crown, Plus, Pencil, Trash2, ChevronLeft, Package,
  GraduationCap, Users, Download, Video, FileText, Globe,
  Calendar, BookOpen, Star, Check, X, MoreVertical,
  Unlock, Timer, Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

const PRICING_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  free:      { label: "Free",      color: "text-emerald-400", bg: "bg-emerald-500/15 border-emerald-500/20" },
  monthly:   { label: "Monthly",   color: "text-blue-400",    bg: "bg-blue-500/15 border-blue-500/20"       },
  quarterly: { label: "Quarterly", color: "text-violet-400",  bg: "bg-violet-500/15 border-violet-500/20"   },
  yearly:    { label: "Yearly",    color: "text-teal-400",    bg: "bg-teal-500/15 border-teal-500/20"       },
  lifetime:  { label: "Lifetime",  color: "text-orange-400",  bg: "bg-orange-500/15 border-orange-500/20"   },
};

const RESOURCE_ICONS: Record<string, any> = {
  digital_product: Package,
  course: GraduationCap,
  community: Users,
  download: Download,
  video: Video,
  document: FileText,
  page: Globe,
  live_event: Calendar,
  coaching: Star,
  future_content: BookOpen,
};

const RESOURCE_LABELS: Record<string, string> = {
  digital_product: "Digital Product",
  course: "Course",
  community: "Community",
  download: "Download",
  video: "Video",
  document: "Document",
  page: "Premium Page",
  live_event: "Live Event",
  coaching: "Coaching",
  future_content: "Future Content",
};

const ACCESS_ICONS: Record<string, any> = {
  instant: Unlock,
  drip: Timer,
  scheduled: Calendar,
  sequential: Lock,
};

/* ─── Plan Form Modal ─────────────────────────────────────── */

function PlanFormModal({
  open, onClose, plan,
}: {
  open: boolean; onClose: () => void; plan?: any;
}) {
  const { toast } = useToast();
  const create = useCreatePlan();
  const update = useUpdatePlan();
  const isEdit = !!plan;

  const [form, setForm] = useState({
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    category: plan?.category ?? "",
    pricingType: plan?.pricingType ?? "monthly",
    price: plan?.price ?? "",
    setupFee: plan?.setupFee ?? "",
    trialDays: plan?.trialDays ?? 0,
    gracePeriodDays: plan?.gracePeriodDays ?? 3,
    autoRenew: plan?.autoRenew ?? true,
    cancellationPolicy: plan?.cancellationPolicy ?? "",
  });

  const set = (k: string) => (v: any) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast({ title: "Name is required", variant: "destructive" }); return; }
    try {
      if (isEdit) {
        await update.mutateAsync({ id: plan.id, ...form });
        toast({ title: "Plan updated" });
      } else {
        await create.mutateAsync(form);
        toast({ title: "Plan created" });
      }
      onClose();
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Plan" : "Create Membership Plan"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Plan Name *</Label>
            <Input placeholder="e.g. Pro Member" value={form.name} onChange={(e) => set("name")(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea placeholder="What's included…" value={form.description} onChange={(e) => set("description")(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Input placeholder="e.g. Creator, Business" value={form.category} onChange={(e) => set("category")(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Pricing Type</Label>
              <Select value={form.pricingType} onValueChange={set("pricingType")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                  <SelectItem value="lifetime">Lifetime</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Price ($)</Label>
              <Input type="number" placeholder="0.00" value={form.price} onChange={(e) => set("price")(e.target.value)} disabled={form.pricingType === "free"} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Setup Fee ($)</Label>
              <Input type="number" placeholder="0.00" value={form.setupFee} onChange={(e) => set("setupFee")(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Trial Days</Label>
              <Input type="number" min="0" value={form.trialDays} onChange={(e) => set("trialDays")(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Grace Period (days)</Label>
              <Input type="number" min="0" value={form.gracePeriodDays} onChange={(e) => set("gracePeriodDays")(parseInt(e.target.value) || 0)} />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <Switch checked={form.autoRenew} onCheckedChange={set("autoRenew")} />
              <Label>Auto Renew</Label>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Cancellation Policy</Label>
            <Textarea placeholder="Your cancellation policy…" value={form.cancellationPolicy} onChange={(e) => set("cancellationPolicy")(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={create.isPending || update.isPending}>
            {isEdit ? "Save Changes" : "Create Plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Access Builder ─────────────────────────────────────── */

function AccessBuilder({ planId }: { planId: string }) {
  const { data, isLoading } = usePlanAccess(planId);
  const create = useCreateAccess();
  const del = useDeleteAccess();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    resourceType: "course",
    resourceName: "",
    accessType: "instant",
    dripDaysAfterSignup: "",
  });

  const rows = data?.access ?? [];

  const handleAdd = async () => {
    if (!form.resourceName.trim()) return;
    try {
      await create.mutateAsync({
        planId,
        ...form,
        dripDaysAfterSignup: form.dripDaysAfterSignup ? parseInt(form.dripDaysAfterSignup) : undefined,
      });
      toast({ title: "Access rule added" });
      setShowForm(false);
      setForm({ resourceType: "course", resourceName: "", accessType: "instant", dripDaysAfterSignup: "" });
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  if (isLoading) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Access Control</h3>
        <Button size="sm" variant="outline" className="gap-1" onClick={() => setShowForm(!showForm)}>
          <Plus className="w-3 h-3" /> Add Access
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-border p-4 space-y-3 bg-muted/20">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Resource Type</Label>
                  <Select value={form.resourceType} onValueChange={(v) => setForm((f) => ({ ...f, resourceType: v }))}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(RESOURCE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Access Type</Label>
                  <Select value={form.accessType} onValueChange={(v) => setForm((f) => ({ ...f, accessType: v }))}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instant">Instant</SelectItem>
                      <SelectItem value="drip">Drip</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="sequential">Sequential</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Resource Name</Label>
                  <Input className="h-8 text-xs" placeholder="e.g. Module 1" value={form.resourceName} onChange={(e) => setForm((f) => ({ ...f, resourceName: e.target.value }))} />
                </div>
                {form.accessType === "drip" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Days After Signup</Label>
                    <Input className="h-8 text-xs" type="number" placeholder="7" value={form.dripDaysAfterSignup} onChange={(e) => setForm((f) => ({ ...f, dripDaysAfterSignup: e.target.value }))} />
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="text-xs" onClick={handleAdd} disabled={create.isPending}>Add</Button>
                <Button size="sm" variant="ghost" className="text-xs" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {rows.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No access rules yet. Add content members can access.
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((r: any) => {
            const Icon = RESOURCE_ICONS[r.resourceType] ?? Package;
            const AIcon = ACCESS_ICONS[r.accessType] ?? Unlock;
            return (
              <div key={r.id} className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 group hover:bg-muted/20 transition-colors">
                <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{r.resourceName || RESOURCE_LABELS[r.resourceType]}</div>
                  <div className="text-xs text-muted-foreground">{RESOURCE_LABELS[r.resourceType]}</div>
                </div>
                <div className="flex items-center gap-2">
                  <AIcon className="w-3.5 h-3.5 text-muted-foreground" />
                  <Badge variant="secondary" className="text-xs py-0">{r.accessType}</Badge>
                  {r.dripDaysAfterSignup && (
                    <span className="text-xs text-muted-foreground">Day {r.dripDaysAfterSignup}</span>
                  )}
                </div>
                <Button
                  variant="ghost" size="icon" className="w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                  onClick={() => del.mutate({ planId, id: r.id })}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── Plan Detail View ───────────────────────────────────── */

function PlanDetail({ id }: { id: string }) {
  const { data, isLoading } = usePlan(id);
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const del = useDeletePlan();

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  const plan = data?.plan;
  if (!plan) return (
    <AppLayout>
      <div className="text-center py-20 text-muted-foreground">Plan not found</div>
    </AppLayout>
  );

  const pc = PRICING_CONFIG[plan.pricingType] ?? PRICING_CONFIG.monthly;

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/memberships/plans">
            <Button variant="ghost" size="sm" className="gap-2">
              <ChevronLeft className="w-4 h-4" /> Plans
            </Button>
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold">{plan.name}</h1>
              {plan.description && <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setEditOpen(true)}>
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
              <Button
                variant="destructive" size="sm" className="gap-2"
                onClick={async () => {
                  await del.mutateAsync(plan.id);
                  toast({ title: "Plan deleted" });
                  window.history.back();
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Pricing", value: pc.label },
              { label: "Price", value: plan.pricingType === "free" ? "Free" : `$${Number(plan.price ?? 0).toFixed(2)}` },
              { label: "Trial Days", value: `${plan.trialDays} days` },
              { label: "Members", value: plan.memberCount },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">{s.label}</div>
                <div className="text-sm font-semibold mt-0.5">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-muted-foreground">Grace Period:</span> {plan.gracePeriodDays} days</div>
            <div><span className="text-muted-foreground">Auto Renew:</span> {plan.autoRenew ? "Yes" : "No"}</div>
            {plan.setupFee && <div><span className="text-muted-foreground">Setup Fee:</span> ${Number(plan.setupFee).toFixed(2)}</div>}
            {plan.category && <div><span className="text-muted-foreground">Category:</span> {plan.category}</div>}
          </div>

          {plan.cancellationPolicy && (
            <div>
              <div className="text-xs text-muted-foreground mb-1">Cancellation Policy</div>
              <p className="text-sm bg-muted/30 rounded-lg p-3">{plan.cancellationPolicy}</p>
            </div>
          )}

          <div className="border-t border-border pt-6">
            <AccessBuilder planId={id} />
          </div>
        </div>

        <PlanFormModal open={editOpen} onClose={() => setEditOpen(false)} plan={plan} />
      </div>
    </AppLayout>
  );
}

/* ─── Plans List ─────────────────────────────────────────── */

export function MembershipPlans() {
  const { data, isLoading } = useListPlans();
  const del = useDeletePlan();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [editPlan, setEditPlan] = useState<any>(null);

  const plans = data?.plans ?? [];

  const handleDelete = async (id: string) => {
    await del.mutateAsync(id);
    toast({ title: "Plan deleted" });
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back */}
        <Link href="/memberships">
          <Button variant="ghost" size="sm" className="gap-2 -ml-2 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4" /> Back to Memberships
          </Button>
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Membership Plans</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Create and manage your membership tiers</p>
          </div>
          <Button className="gap-2" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> New Plan
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5">
                <Skeleton className="h-5 w-32 mb-2" />
                <Skeleton className="h-4 w-full mb-4" />
                <Skeleton className="h-8 w-20" />
              </div>
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Crown className="w-14 h-14 text-muted-foreground/20 mb-4" />
            <h3 className="text-lg font-semibold mb-1">No plans yet</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-xs">Create your first membership plan to start enrolling members</p>
            <Button className="gap-2" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Create First Plan
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {plans.map((plan: any, i: number) => {
                const pc = PRICING_CONFIG[plan.pricingType] ?? PRICING_CONFIG.monthly;
                return (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4 group hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{plan.name}</h3>
                        {plan.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{plan.description}</p>
                        )}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-3.5 h-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditPlan(plan)}>
                            <Pencil className="w-3.5 h-3.5 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(plan.id)}>
                            <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${pc.bg} ${pc.color}`}>
                        {pc.label}
                      </span>
                      {plan.pricingType !== "free" && plan.price && (
                        <span className="text-sm font-bold">${Number(plan.price).toFixed(2)}</span>
                      )}
                      {plan.trialDays > 0 && (
                        <span className="text-xs text-muted-foreground">{plan.trialDays}d trial</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{plan.memberCount} members</span>
                      <Badge variant={plan.status === "active" ? "default" : "secondary"} className="text-xs">
                        {plan.status}
                      </Badge>
                    </div>

                    <Link href={`/memberships/plans/${plan.id}`}>
                      <Button variant="outline" size="sm" className="w-full text-xs">
                        Manage Plan
                      </Button>
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        <PlanFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
        {editPlan && <PlanFormModal open={!!editPlan} onClose={() => setEditPlan(null)} plan={editPlan} />}
      </div>
    </AppLayout>
  );
}

export function MembershipPlanDetail() {
  const params = useParams<{ id: string }>();
  return <PlanDetail id={params.id} />;
}
