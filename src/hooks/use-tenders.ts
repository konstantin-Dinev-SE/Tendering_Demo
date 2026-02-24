"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { PaginatedResponse } from "@/types/api";
import type { Tender, TenderSearchFilters, TenderDocument } from "@/types/tender";

export function useTenderSearch(filters: TenderSearchFilters | null) {
  return useQuery<PaginatedResponse<Tender>>({
    queryKey: ["tenders", "search", filters],
    queryFn: () =>
      fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filters),
      }).then((r) => {
        if (!r.ok) throw new Error("Search failed");
        return r.json();
      }),
    enabled: !!filters,
  });
}

export function usePublicTenders(page = 1, pageSize = 20) {
  return useQuery<PaginatedResponse<Tender>>({
    queryKey: ["tenders", "public", page, pageSize],
    queryFn: () =>
      fetch(`/api/tenders/public?page=${page}&pageSize=${pageSize}`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch public tenders");
        return r.json();
      }),
  });
}

export function useTender(id: string | null) {
  return useQuery<Tender>({
    queryKey: ["tenders", id],
    queryFn: () =>
      fetch(`/api/tenders/${id}`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch tender");
        return r.json();
      }),
    enabled: !!id,
  });
}

export function useTenderDocuments(tenderId: string | null) {
  return useQuery<TenderDocument[]>({
    queryKey: ["tenders", tenderId, "documents"],
    queryFn: () =>
      fetch(`/api/tenders/${tenderId}/documents`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch documents");
        return r.json();
      }),
    enabled: !!tenderId,
  });
}

export function useCreateTender() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Tender>) =>
      fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create tender");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenders"] });
    },
  });
}
