import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useMembershipAnalytics, useMembershipStats } from "@/lib/membership-api";
import { motion } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { DollarSign, TrendingUp, Users, Activity, BarChart3, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = ["#6366f1", "#f43f5e", "#10b981", "#f59e0b", "#06b6d4"];

function ChartCard({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-xl border border-border bg-card p-5"
    >
      <h3 className="text-sm font-semibold mb-4">{title}</h3>
      {children}
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card/95 backdrop-blur px-3 py-2 shadow-xl text-xs">
      <div className="font-medium mb-1 text-foreground">{label}</div>
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ color: p.color }} className="flex items-center gap-2">
          <span>{p.name}:</span>
          <span className="font-medium">
            {p.name?.toLowerCase().includes("revenue") || p.name?.toLowerCase().includes("mrr")
              ? `$${Number(p.value).toLocaleString()}`
              : p.name?.toLowerCase().includes("rate")
              ? `${p.value}%`
              : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

function StatPill({ label, value, icon: Icon, color }: { label: string; value: any; icon: any; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
      <div className={`w-9 h-9 rounded-lg ${color} flex items-center justify-center`}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-bold">{value}</div>
      </div>
    </div>
  );
}

function fmt(n: number) {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
}

export function MembershipAnalytics() {
  const { data: analytics, isLoading: analyticsLoading } = useMembershipAnalytics();
  const { data: stats, isLoading: statsLoading } = useMembershipStats();

  const isLoading = analyticsLoading || statsLoading;

  const growth = analytics?.growth ?? [];
  const planPopularity = analytics?.planPopularity ?? [];
  const activeVsInactive = analytics?.activeVsInactive ?? [];
  const retention = analytics?.retention ?? [];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Back */}
        <Link href="/memberships">
          <Button variant="ghost" size="sm" className="gap-2 -ml-2 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4" /> Back to Memberships
          </Button>
        </Link>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Membership Analytics</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Revenue, growth, and retention metrics</p>
        </div>

        {/* Key Metrics Row */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3"
          >
            <StatPill label="MRR" value={fmt(stats?.mrr ?? 0)} icon={DollarSign} color="bg-violet-500" />
            <StatPill label="ARR" value={fmt(stats?.arr ?? 0)} icon={TrendingUp} color="bg-teal-500" />
            <StatPill label="Active Members" value={stats?.activeMembers ?? 0} icon={Users} color="bg-emerald-500" />
            <StatPill label="Churn Rate" value={`${stats?.churnRate ?? 0}%`} icon={Activity} color="bg-rose-500" />
          </motion.div>
        )}

        {/* Charts Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5">
                <Skeleton className="h-4 w-32 mb-4" />
                <Skeleton className="h-48 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Member Growth */}
            <ChartCard title="Member Growth" delay={0.1}>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={growth}>
                  <defs>
                    <linearGradient id="membersGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="members" stroke="#6366f1" strokeWidth={2} fill="url(#membersGrad)" name="Members" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Revenue Growth */}
            <ChartCard title="Revenue Growth" delay={0.15}>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={growth}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fill="url(#revenueGrad)" name="Revenue ($)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Plan Popularity */}
            <ChartCard title="Plan Popularity" delay={0.2}>
              {planPopularity.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground text-sm">
                  <BarChart3 className="w-8 h-8 mb-2 opacity-30" />
                  Create plans to see popularity data
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={planPopularity} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={80} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="members" fill="#6366f1" radius={[0, 4, 4, 0]} name="Members" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            {/* Retention Rate */}
            <ChartCard title="Retention Rate" delay={0.25}>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={retention}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="rate" stroke="#f59e0b" strokeWidth={2.5} dot={false} name="Retention Rate (%)" />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Active vs Inactive */}
            <ChartCard title="Active vs Inactive Members" delay={0.3}>
              <div className="flex items-center justify-center">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={activeVsInactive.length > 0 ? activeVsInactive : [{ name: "No data", value: 1, fill: "hsl(var(--muted))" }]}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {activeVsInactive.map((entry: any, i: number) => (
                        <Cell key={i} fill={entry.fill ?? COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend formatter={(v) => <span style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
