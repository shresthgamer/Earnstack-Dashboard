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

/* ─── Websites ─── */

export const websiteKeys = {
  all: ["websites"] as const,
  stats: () => [...websiteKeys.all, "stats"] as const,
  list: (params?: object) => [...websiteKeys.all, "list", params] as const,
  detail: (id: string) => [...websiteKeys.all, id] as const,
  pages: (id: string) => [...websiteKeys.all, id, "pages"] as const,
  page: (wid: string, pid: string) => [...websiteKeys.all, wid, "pages", pid] as const,
  funnels: (id: string) => [...websiteKeys.all, id, "funnels"] as const,
  funnel: (wid: string, fid: string) => [...websiteKeys.all, wid, "funnels", fid] as const,
  media: (id: string) => [...websiteKeys.all, id, "media"] as const,
  templates: (params?: object) => ["website-templates", params] as const,
};

export function useWebsiteStats() {
  return useQuery({ queryKey: websiteKeys.stats(), queryFn: () => apiFetch<any>("/websites/stats") });
}

export function useListWebsites(params?: { status?: string; search?: string }) {
  return useQuery({
    queryKey: websiteKeys.list(params),
    queryFn: () => {
      const q = new URLSearchParams();
      if (params?.status && params.status !== "all") q.set("status", params.status);
      if (params?.search) q.set("search", params.search);
      return apiFetch<{ data: any[]; total: number }>(`/websites?${q}`);
    },
  });
}

export function useGetWebsite(id: string) {
  return useQuery({
    queryKey: websiteKeys.detail(id),
    queryFn: () => apiFetch<any>(`/websites/${id}`),
    enabled: !!id,
  });
}

export function useCreateWebsite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => apiFetch<any>("/websites", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: websiteKeys.all }),
  });
}

export function useUpdateWebsite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiFetch<any>(`/websites/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: websiteKeys.detail(id) });
      qc.invalidateQueries({ queryKey: websiteKeys.list() });
    },
  });
}

export function useDeleteWebsite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/websites/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: websiteKeys.all }),
  });
}

export function usePublishWebsite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<any>(`/websites/${id}/publish`, { method: "POST" }),
    onSuccess: (_, id) => qc.invalidateQueries({ queryKey: websiteKeys.detail(id) }),
  });
}

/* ─── Pages ─── */

export function useListPages(websiteId: string) {
  return useQuery({
    queryKey: websiteKeys.pages(websiteId),
    queryFn: () => apiFetch<any[]>(`/websites/${websiteId}/pages`),
    enabled: !!websiteId,
  });
}

export function useGetPage(websiteId: string, pageId: string) {
  return useQuery({
    queryKey: websiteKeys.page(websiteId, pageId),
    queryFn: () => apiFetch<any>(`/websites/${websiteId}/pages/${pageId}`),
    enabled: !!websiteId && !!pageId,
  });
}

export function useCreatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, data }: { websiteId: string; data: any }) =>
      apiFetch<any>(`/websites/${websiteId}/pages`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.pages(websiteId) }),
  });
}

export function useUpdatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, pageId, data }: { websiteId: string; pageId: string; data: any }) =>
      apiFetch<any>(`/websites/${websiteId}/pages/${pageId}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (_, { websiteId, pageId }) => {
      qc.invalidateQueries({ queryKey: websiteKeys.page(websiteId, pageId) });
      qc.invalidateQueries({ queryKey: websiteKeys.pages(websiteId) });
    },
  });
}

export function useDeletePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, pageId }: { websiteId: string; pageId: string }) =>
      apiFetch<void>(`/websites/${websiteId}/pages/${pageId}`, { method: "DELETE" }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.pages(websiteId) }),
  });
}

export function useDuplicatePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, pageId }: { websiteId: string; pageId: string }) =>
      apiFetch<any>(`/websites/${websiteId}/pages/${pageId}/duplicate`, { method: "POST" }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.pages(websiteId) }),
  });
}

/* ─── Funnels ─── */

export function useListFunnels(websiteId: string) {
  return useQuery({
    queryKey: websiteKeys.funnels(websiteId),
    queryFn: () => apiFetch<any[]>(`/websites/${websiteId}/funnels`),
    enabled: !!websiteId,
  });
}

export function useGetFunnel(websiteId: string, funnelId: string) {
  return useQuery({
    queryKey: websiteKeys.funnel(websiteId, funnelId),
    queryFn: () => apiFetch<any>(`/websites/${websiteId}/funnels/${funnelId}`),
    enabled: !!websiteId && !!funnelId,
  });
}

export function useCreateFunnel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, data }: { websiteId: string; data: any }) =>
      apiFetch<any>(`/websites/${websiteId}/funnels`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.funnels(websiteId) }),
  });
}

export function useUpdateFunnel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, funnelId, data }: { websiteId: string; funnelId: string; data: any }) =>
      apiFetch<any>(`/websites/${websiteId}/funnels/${funnelId}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (_, { websiteId, funnelId }) => {
      qc.invalidateQueries({ queryKey: websiteKeys.funnel(websiteId, funnelId) });
    },
  });
}

export function useDeleteFunnel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, funnelId }: { websiteId: string; funnelId: string }) =>
      apiFetch<void>(`/websites/${websiteId}/funnels/${funnelId}`, { method: "DELETE" }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.funnels(websiteId) }),
  });
}

/* ─── Media ─── */

export function useListMedia(websiteId: string) {
  return useQuery({
    queryKey: websiteKeys.media(websiteId),
    queryFn: () => apiFetch<any[]>(`/websites/${websiteId}/media`),
    enabled: !!websiteId,
  });
}

export function useAddMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, data }: { websiteId: string; data: any }) =>
      apiFetch<any>(`/websites/${websiteId}/media`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.media(websiteId) }),
  });
}

export function useDeleteMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ websiteId, mediaId }: { websiteId: string; mediaId: string }) =>
      apiFetch<void>(`/websites/${websiteId}/media/${mediaId}`, { method: "DELETE" }),
    onSuccess: (_, { websiteId }) => qc.invalidateQueries({ queryKey: websiteKeys.media(websiteId) }),
  });
}

/* ─── Templates ─── */

export function useListTemplates(category?: string) {
  return useQuery({
    queryKey: websiteKeys.templates({ category }),
    queryFn: () => {
      const q = category ? `?category=${category}` : "";
      return apiFetch<any[]>(`/website-templates${q}`);
    },
  });
}
