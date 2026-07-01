import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  useMembershipStats,
  useListMembers,
  useListPlans,
} from "@/lib/membership-api";
import { motion } from "framer-motion";
import {
  Users, TrendingUp, DollarSign, UserCheck, UserX, Clock,
  Plus, Crown, BarChart3, Zap, ChevronRight,
  ArrowUpRight, Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

function StatCard({
  label, value, icon: Icon, color, sub, delay = 0,
}: {
  label: string; value: string | number; icon: any; color: string; sub?: string; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground font-medium">{label}</span>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </div>
    </motion.div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  trial: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  expired: "bg-rose-500/15 text-rose-400 border-rose-500/20",
  cancelled: "bg-slate-500/15 text-slate-400 border-slate-500/20",
  paused: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  suspended: "bg-orange-500/15 text-orange-400 border-orange-500/20",
};

const PRICING_LABELS: Record<string, string> = {
  free: "Free",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
  lifetime: "Lifetime",
};

function fmt(n: number) {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
}

export function MembershipDashboard() {
  const { data: stats, isLoading: statsLoading } = useMembershipStats();
  const { data: membersData, isLoading: membersLoading } = useListMembers({ limit: "8" } as any);
  const { data: plansData, isLoading: plansLoading } = useListPlans();

  const members = membersData?.members ?? [];
  const plans = plansData?.plans ?? [];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Memberships</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Manage your membership plans and subscribers
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/memberships/analytics">
              <Button variant="outline" size="sm" className="gap-2">
                <BarChart3 className="w-4 h-4" /> Analytics
              </Button>
            </Link>
            <Link href="/memberships/plans">
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" /> New Plan
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statsLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5">
                <Skeleton className="h-4 w-24 mb-4" />
                <Skeleton className="h-8 w-16" />
              </div>
            ))
          ) : (
            <>
              <StatCard label="Total Members" value={stats?.totalMembers ?? 0} icon={Users} color="bg-indigo-500" delay={0} />
              <StatCard label="Active Members" value={stats?.activeMembers ?? 0} icon={UserCheck} color="bg-emerald-500" delay={0.05} />
              <StatCard label="Trial Members" value={stats?.trialMembers ?? 0} icon={Clock} color="bg-blue-500" delay={0.1} />
              <StatCard label="Expired" value={stats?.expiredMembers ?? 0} icon={UserX} color="bg-rose-500" delay={0.15} />
              <StatCard label="MRR" value={fmt(stats?.mrr ?? 0)} icon={DollarSign} color="bg-violet-500" sub="Monthly Recurring Revenue" delay={0.2} />
              <StatCard label="ARR" value={fmt(stats?.arr ?? 0)} icon={TrendingUp} color="bg-teal-500" sub="Annual Recurring Revenue" delay={0.25} />
              <StatCard label="Churn Rate" value={`${stats?.churnRate ?? 0}%`} icon={Activity} color="bg-orange-500" delay={0.3} />
              <StatCard label="Active Plans" value={stats?.activePlans ?? 0} icon={Crown} color="bg-pink-500" delay={0.35} />
            </>
          )}
        </div>

        {/* Bottom grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Recent Members */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="lg:col-span-3 rounded-xl border border-border bg-card overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm">Recent Members</h2>
              <Link href="/memberships/members">
                <Button variant="ghost" size="sm" className="gap-1 text-xs text-muted-foreground">
                  View all <ChevronRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
            <div className="divide-y divide-border">
              {membersLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-5 py-3">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div className="flex-1 space-y-1">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))
                : members.length === 0
                ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Users className="w-10 h-10 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">No members yet</p>
                    <Link href="/memberships/members">
                      <Button variant="outline" size="sm" className="mt-3 gap-2">
                        <Plus className="w-3 h-3" /> Enroll Member
                      </Button>
                    </Link>
                  </div>
                )
                : members.slice(0, 8).map((m: any) => (
                  <div key={m.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                      {m.memberName?.charAt(0).toUpperCase() ?? "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{m.memberName}</div>
                      <div className="text-xs text-muted-foreground truncate">{m.memberEmail}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground hidden sm:block">{m.planName}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[m.status] ?? STATUS_COLORS.expired}`}>
                        {m.status}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </motion.div>

          {/* Plans Overview */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.35 }}
            className="lg:col-span-2 rounded-xl border border-border bg-card overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-sm">Your Plans</h2>
              <Link href="/memberships/plans">
                <Button variant="ghost" size="sm" className="gap-1 text-xs text-muted-foreground">
                  Manage <ChevronRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
            <div className="p-5 space-y-3">
              {plansLoading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="rounded-lg border border-border p-3">
                      <Skeleton className="h-4 w-24 mb-2" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  ))
                : plans.length === 0
                ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Crown className="w-10 h-10 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">No plans yet</p>
                    <Link href="/memberships/plans">
                      <Button variant="outline" size="sm" className="mt-3 gap-2">
                        <Plus className="w-3 h-3" /> Create Plan
                      </Button>
                    </Link>
                  </div>
                )
                : plans.map((p: any) => (
                  <Link key={p.id} href={`/memberships/plans/${p.id}`}>
                    <div className="rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors cursor-pointer group">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{p.name}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs py-0">
                          {PRICING_LABELS[p.pricingType] ?? p.pricingType}
                        </Badge>
                        {p.price && (
                          <span className="text-xs text-muted-foreground">${Number(p.price).toFixed(2)}</span>
                        )}
                        <span className="text-xs text-muted-foreground ml-auto">{p.memberCount} members</span>
                      </div>
                    </div>
                  </Link>
                ))}

              {plans.length > 0 && (
                <Link href="/memberships/plans">
                  <Button variant="outline" size="sm" className="w-full gap-2 mt-2">
                    <Plus className="w-3 h-3" /> Create Plan
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          {[
            { label: "Manage Plans", href: "/memberships/plans", icon: Crown, color: "text-violet-400" },
            { label: "View Members", href: "/memberships/members", icon: Users, color: "text-emerald-400" },
            { label: "Analytics", href: "/memberships/analytics", icon: BarChart3, color: "text-blue-400" },
            { label: "Drip Content", href: "/memberships/drip", icon: Zap, color: "text-orange-400" },
          ].map((a) => (
            <Link key={a.href} href={a.href}>
              <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3 hover:bg-muted/30 transition-colors cursor-pointer group">
                <a.icon className={`w-5 h-5 ${a.color}`} />
                <span className="text-sm font-medium">{a.label}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </Link>
          ))}
        </motion.div>
      </div>
    </AppLayout>
  );
}
