import { AppLayout } from "@/components/layout/AppLayout";
import { useListMembers, useMembershipStats, useListPlans } from "@/lib/membership-api";
import { motion } from "framer-motion";
import {
  User, Crown, BookOpen, Download, Users, CreditCard,
  Shield, Bell, FileText, ChevronRight, CheckCircle2,
  Star, Zap, Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_STYLES: Record<string, string> = {
  active:    "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  trial:     "bg-blue-500/15 text-blue-400 border-blue-500/20",
  expired:   "bg-rose-500/15 text-rose-400 border-rose-500/20",
  cancelled: "bg-slate-500/15 text-slate-400 border-slate-500/20",
  paused:    "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
};

function BenefitRow({ icon: Icon, label, available }: { icon: any; label: string; available: boolean }) {
  return (
    <div className={`flex items-center gap-3 py-3 border-b border-border last:border-0 ${available ? "" : "opacity-40"}`}>
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${available ? "bg-primary/10" : "bg-muted"}`}>
        {available ? <Icon className="w-3.5 h-3.5 text-primary" /> : <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
      </div>
      <span className="text-sm flex-1">{label}</span>
      {available
        ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        : <Badge variant="secondary" className="text-xs py-0">Locked</Badge>}
    </div>
  );
}

export function MemberPortal() {
  const { data: membersData, isLoading: membersLoading } = useListMembers();
  const { data: stats, isLoading: statsLoading } = useMembershipStats();
  const { data: plansData, isLoading: plansLoading } = useListPlans();

  const isLoading = membersLoading || statsLoading || plansLoading;
  const members = membersData?.members ?? [];
  const plans = plansData?.plans ?? [];

  const activePlan = plans.find((p: any) => p.status === "active") ?? plans[0];
  const sampleMember = members[0];

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Member Portal</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Preview what your members see when they log in</p>
        </div>

        {/* Portal Preview Frame */}
        <div className="rounded-2xl border-2 border-border overflow-hidden shadow-xl">
          {/* Portal Topbar */}
          <div className="bg-gradient-to-r from-primary/20 via-primary/10 to-transparent border-b border-border px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <Crown className="w-4 h-4 text-primary" />
              </div>
              <span className="font-semibold text-sm">Member Portal</span>
            </div>
            <span className="text-xs text-muted-foreground bg-muted/50 px-3 py-1 rounded-full">Preview Mode</span>
          </div>

          <div className="bg-background p-6 space-y-6">
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
              </div>
            ) : (
              <>
                {/* Member welcome card */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-border bg-card p-5 flex items-center gap-4"
                >
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary shrink-0">
                    {sampleMember?.memberName?.charAt(0).toUpperCase() ?? "J"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-lg">{sampleMember?.memberName ?? "Jane Doe"}</h2>
                    <p className="text-sm text-muted-foreground">{sampleMember?.memberEmail ?? "jane@example.com"}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Crown className="w-3.5 h-3.5 text-primary" />
                      <span className="text-xs font-medium text-primary">{sampleMember?.planName ?? activePlan?.name ?? "Pro Member"}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_STYLES[sampleMember?.status ?? "active"]}`}>
                        {sampleMember?.status ?? "active"}
                      </span>
                    </div>
                  </div>
                  {sampleMember?.renewalDate && (
                    <div className="text-right text-xs text-muted-foreground shrink-0">
                      <div>Renews</div>
                      <div className="font-medium text-foreground">{new Date(sampleMember.renewalDate).toLocaleDateString()}</div>
                    </div>
                  )}
                </motion.div>

                {/* Dashboard grid */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="grid grid-cols-2 md:grid-cols-4 gap-3"
                >
                  {[
                    { icon: BookOpen, label: "My Courses", value: "Continue", color: "text-violet-400 bg-violet-500/10" },
                    { icon: Download, label: "Downloads", value: "Browse", color: "text-teal-400 bg-teal-500/10" },
                    { icon: Users, label: "Community", value: "Join", color: "text-blue-400 bg-blue-500/10" },
                    { icon: FileText, label: "Invoices", value: "View", color: "text-orange-400 bg-orange-500/10" },
                  ].map((item, i) => (
                    <div key={i} className="rounded-xl border border-border bg-card p-4 flex flex-col gap-2 hover:border-primary/30 transition-colors cursor-pointer group">
                      <div className={`w-9 h-9 rounded-lg ${item.color} flex items-center justify-center`}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <div className="text-xs font-medium">{item.label}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 group-hover:text-primary transition-colors">
                        {item.value} <ChevronRight className="w-3 h-3" />
                      </div>
                    </div>
                  ))}
                </motion.div>

                {/* Membership benefits */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  {/* Benefits */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                      <Star className="w-4 h-4 text-primary" /> Membership Benefits
                    </h3>
                    <div>
                      <BenefitRow icon={BookOpen} label="All Courses" available={true} />
                      <BenefitRow icon={Download} label="Digital Downloads" available={true} />
                      <BenefitRow icon={Users} label="Community Access" available={true} />
                      <BenefitRow icon={Zap} label="Live Events" available={true} />
                      <BenefitRow icon={Star} label="Coaching Sessions" available={false} />
                    </div>
                  </div>

                  {/* Subscription management */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary" /> Manage Subscription
                    </h3>
                    <div className="space-y-2">
                      {[
                        { label: "Upgrade Plan", icon: Crown, color: "text-violet-400" },
                        { label: "Change Billing Cycle", icon: CreditCard, color: "text-blue-400" },
                        { label: "Pause Subscription", icon: Shield, color: "text-yellow-400" },
                        { label: "Cancel Membership", icon: User, color: "text-rose-400" },
                      ].map((a, i) => (
                        <button key={i} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-border hover:bg-muted/30 transition-colors text-left group">
                          <a.icon className={`w-4 h-4 ${a.color}`} />
                          <span className="text-sm">{a.label}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>

                {/* Stats row */}
                {stats && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="rounded-xl border border-primary/20 bg-primary/5 p-5"
                  >
                    <h3 className="font-semibold text-sm mb-3 text-primary">Platform Overview</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold">{stats.activeMembers ?? 0}</div>
                        <div className="text-xs text-muted-foreground">Active Members</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold">{plans.length}</div>
                        <div className="text-xs text-muted-foreground">Available Plans</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold">{stats.activePlans ?? 0}</div>
                        <div className="text-xs text-muted-foreground">Active Tiers</div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
