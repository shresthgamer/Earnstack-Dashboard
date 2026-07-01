import { useState } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useListDrip,
  useCreateDrip,
  useUpdateDrip,
  useDeleteDrip,
  useListPlans,
} from "@/lib/membership-api";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap, Plus, Trash2, MoreVertical, Clock, Calendar,
  BookOpen, Package, ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const TRIGGER_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  after_signup:       { label: "After Signup",       color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/20",  icon: Clock     },
  specific_date:      { label: "Specific Date",      color: "text-blue-400 bg-blue-500/15 border-blue-500/20",           icon: Calendar  },
  weekly:             { label: "Weekly",             color: "text-violet-400 bg-violet-500/15 border-violet-500/20",     icon: Clock     },
  monthly:            { label: "Monthly",            color: "text-teal-400 bg-teal-500/15 border-teal-500/20",           icon: Calendar  },
  manual:             { label: "Manual",             color: "text-orange-400 bg-orange-500/15 border-orange-500/20",     icon: Zap       },
  lesson_completion:  { label: "Lesson Completion",  color: "text-pink-400 bg-pink-500/15 border-pink-500/20",           icon: BookOpen  },
};

const RESOURCE_OPTIONS = [
  { value: "course", label: "Course" },
  { value: "lesson", label: "Lesson" },
  { value: "digital_product", label: "Digital Product" },
  { value: "document", label: "Document" },
  { value: "video", label: "Video" },
  { value: "community", label: "Community" },
];

function CreateDripModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const { data: plansData } = useListPlans();
  const create = useCreateDrip();
  const plans = plansData?.plans ?? [];

  const [form, setForm] = useState({
    planId: "",
    name: "",
    description: "",
    resourceType: "course",
    resourceName: "",
    triggerType: "after_signup",
    daysAfterSignup: "",
    releaseDate: "",
  });

  const set = (k: string) => (v: any) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.planId || !form.name || !form.resourceName) {
      toast({ title: "Plan, name and resource are required", variant: "destructive" });
      return;
    }
    try {
      await create.mutateAsync({
        ...form,
        daysAfterSignup: form.daysAfterSignup ? parseInt(form.daysAfterSignup) : undefined,
        releaseDate: form.releaseDate || undefined,
      });
      toast({ title: "Drip schedule created" });
      onClose();
      setForm({ planId: "", name: "", description: "", resourceType: "course", resourceName: "", triggerType: "after_signup", daysAfterSignup: "", releaseDate: "" });
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Drip Schedule</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Plan *</Label>
            <Select value={form.planId} onValueChange={set("planId")}>
              <SelectTrigger><SelectValue placeholder="Select a plan" /></SelectTrigger>
              <SelectContent>
                {plans.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Schedule Name *</Label>
            <Input placeholder="e.g. Week 1 Content" value={form.name} onChange={(e) => set("name")(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea placeholder="What gets unlocked…" value={form.description} onChange={(e) => set("description")(e.target.value)} rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Resource Type</Label>
              <Select value={form.resourceType} onValueChange={set("resourceType")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {RESOURCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Resource Name *</Label>
              <Input placeholder="e.g. Module 3" value={form.resourceName} onChange={(e) => set("resourceName")(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Trigger Type</Label>
            <Select value={form.triggerType} onValueChange={set("triggerType")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TRIGGER_CONFIG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {form.triggerType === "after_signup" && (
            <div className="space-y-1.5">
              <Label>Days After Signup</Label>
              <Input type="number" min="0" placeholder="7" value={form.daysAfterSignup} onChange={(e) => set("daysAfterSignup")(e.target.value)} />
            </div>
          )}
          {form.triggerType === "specific_date" && (
            <div className="space-y-1.5">
              <Label>Release Date</Label>
              <Input type="date" value={form.releaseDate} onChange={(e) => set("releaseDate")(e.target.value)} />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={create.isPending}>Create Schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DripContent() {
  const { toast } = useToast();
  const [planFilter, setPlanFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  const { data: plansData } = useListPlans();
  const { data, isLoading } = useListDrip({ planId: planFilter === "all" ? undefined : planFilter });
  const updateDrip = useUpdateDrip();
  const del = useDeleteDrip();

  const plans = plansData?.plans ?? [];
  const schedules = data?.schedules ?? [];

  const toggleActive = async (s: any) => {
    await updateDrip.mutateAsync({ id: s.id, isActive: !s.isActive });
    toast({ title: s.isActive ? "Schedule deactivated" : "Schedule activated" });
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

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Drip Content</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Schedule content releases for your members</p>
          </div>
          <Button className="gap-2" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> New Schedule
          </Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <Select value={planFilter} onValueChange={setPlanFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Plans" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Plans</SelectItem>
              {plans.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Schedules */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4">
                <Skeleton className="h-4 w-40 mb-2" />
                <Skeleton className="h-3 w-64" />
              </div>
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Zap className="w-14 h-14 text-muted-foreground/20 mb-4" />
            <h3 className="text-lg font-semibold mb-1">No drip schedules yet</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-xs">
              Automatically release content to members over time
            </p>
            <Button className="gap-2" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Create First Schedule
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {schedules.map((s: any, i: number) => {
                const tc = TRIGGER_CONFIG[s.triggerType] ?? TRIGGER_CONFIG.after_signup;
                const TIcon = tc.icon;
                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`rounded-xl border bg-card p-5 flex items-start gap-4 transition-opacity ${!s.isActive ? "opacity-60" : ""} ${s.isActive ? "border-border" : "border-border/50"}`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <TIcon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-sm">{s.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${tc.color}`}>
                          {tc.label}
                        </span>
                        {!s.isActive && (
                          <Badge variant="secondary" className="text-xs py-0">Inactive</Badge>
                        )}
                      </div>
                      {s.description && (
                        <p className="text-xs text-muted-foreground mb-2">{s.description}</p>
                      )}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <Package className="w-3 h-3" />
                          {s.resourceName} ({s.resourceType})
                        </span>
                        {s.daysAfterSignup != null && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Day {s.daysAfterSignup}
                          </span>
                        )}
                        {s.releaseDate && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(s.releaseDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Switch
                        checked={s.isActive}
                        onCheckedChange={() => toggleActive(s)}
                      />
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="w-7 h-7">
                            <MoreVertical className="w-3.5 h-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={async () => {
                              await del.mutateAsync(s.id);
                              toast({ title: "Schedule deleted" });
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        <CreateDripModal open={createOpen} onClose={() => setCreateOpen(false)} />
      </div>
    </AppLayout>
  );
}
