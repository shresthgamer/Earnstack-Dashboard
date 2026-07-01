import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const BASE = "/api";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const membershipKeys = {
  all: ["membership"] as const,
  stats: () => [...membershipKeys.all, "stats"] as const,
  analytics: () => [...membershipKeys.all, "analytics"] as const,
  plans: (params?: object) => [...membershipKeys.all, "plans", params] as const,
  plan: (id: string) => [...membershipKeys.all, "plans", id] as const,
  planAccess: (id: string) => [...membershipKeys.all, "plans", id, "access"] as const,
  members: (params?: object) => [...membershipKeys.all, "members", params] as const,
  member: (id: string) => [...membershipKeys.all, "members", id] as const,
  drip: (params?: object) => [...membershipKeys.all, "drip", params] as const,
  notifications: () => [...membershipKeys.all, "notifications"] as const,
};

/* ─── Stats ─── */

export function useMembershipStats() {
  return useQuery({
    queryKey: membershipKeys.stats(),
    queryFn: () => apiFetch<any>("/membership/stats"),
  });
}

/* ─── Analytics ─── */

export function useMembershipAnalytics() {
  return useQuery({
    queryKey: membershipKeys.analytics(),
    queryFn: () => apiFetch<any>("/membership/analytics"),
  });
}

/* ─── Plans ─── */

export function useListPlans() {
  return useQuery({
    queryKey: membershipKeys.plans(),
    queryFn: () => apiFetch<any>("/membership-plans"),
  });
}

export function usePlan(id: string) {
  return useQuery({
    queryKey: membershipKeys.plan(id),
    queryFn: () => apiFetch<any>(`/membership-plans/${id}`),
    enabled: !!id,
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) =>
      apiFetch<any>("/membership-plans", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: membershipKeys.plans() }),
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: any) =>
      apiFetch<any>(`/membership-plans/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (_d, { id }) => {
      qc.invalidateQueries({ queryKey: membershipKeys.plans() });
      qc.invalidateQueries({ queryKey: membershipKeys.plan(id) });
    },
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<any>(`/membership-plans/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: membershipKeys.plans() }),
  });
}

/* ─── Access Control ─── */

export function usePlanAccess(planId: string) {
  return useQuery({
    queryKey: membershipKeys.planAccess(planId),
    queryFn: () => apiFetch<any>(`/membership-plans/${planId}/access`),
    enabled: !!planId,
  });
}

export function useCreateAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, ...data }: any) =>
      apiFetch<any>(`/membership-plans/${planId}/access`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (_d, { planId }) =>
      qc.invalidateQueries({ queryKey: membershipKeys.planAccess(planId) }),
  });
}

export function useDeleteAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) =>
      apiFetch<any>(`/membership-plans/${planId}/access/${id}`, { method: "DELETE" }),
    onSuccess: (_d, { planId }) =>
      qc.invalidateQueries({ queryKey: membershipKeys.planAccess(planId) }),
  });
}

/* ─── Members / Subscriptions ─── */

export function useListMembers(params?: { status?: string; planId?: string; search?: string }) {
  return useQuery({
    queryKey: membershipKeys.members(params),
    queryFn: () => {
      const q = new URLSearchParams();
      if (params?.status && params.status !== "all") q.set("status", params.status);
      if (params?.planId) q.set("planId", params.planId);
      if (params?.search) q.set("search", params.search);
      const qs = q.toString();
      return apiFetch<any>(`/memberships${qs ? `?${qs}` : ""}`);
    },
  });
}

export function useMember(id: string) {
  return useQuery({
    queryKey: membershipKeys.member(id),
    queryFn: () => apiFetch<any>(`/memberships/${id}`),
    enabled: !!id,
  });
}

export function useCreateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) =>
      apiFetch<any>("/memberships", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: membershipKeys.members() });
      qc.invalidateQueries({ queryKey: membershipKeys.stats() });
    },
  });
}

export function useUpdateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: any) =>
      apiFetch<any>(`/memberships/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (_d, { id }) => {
      qc.invalidateQueries({ queryKey: membershipKeys.members() });
      qc.invalidateQueries({ queryKey: membershipKeys.member(id) });
      qc.invalidateQueries({ queryKey: membershipKeys.stats() });
    },
  });
}

export function useDeleteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<any>(`/memberships/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: membershipKeys.members() });
      qc.invalidateQueries({ queryKey: membershipKeys.stats() });
    },
  });
}

/* ─── Drip Schedules ─── */

export function useListDrip(params?: { planId?: string }) {
  return useQuery({
    queryKey: membershipKeys.drip(params),
    queryFn: () => {
      const q = new URLSearchParams();
      if (params?.planId) q.set("planId", params.planId);
      return apiFetch<any>(`/membership/drip-schedules${q.toString() ? `?${q}` : ""}`);
    },
  });
}

export function useCreateDrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) =>
      apiFetch<any>("/membership/drip-schedules", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: membershipKeys.drip() }),
  });
}

export function useUpdateDrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: any) =>
      apiFetch<any>(`/membership/drip-schedules/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: membershipKeys.drip() }),
  });
}

export function useDeleteDrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<any>(`/membership/drip-schedules/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: membershipKeys.drip() }),
  });
}

/* ─── Notifications ─── */

export function useListNotifications() {
  return useQuery({
    queryKey: membershipKeys.notifications(),
    queryFn: () => apiFetch<any>("/membership/notifications"),
  });
}
