"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Offer, CreateOfferRequest, SubmitOfferRequest } from "@/types/offer";

export function useOffers(page = 1, pageSize = 20) {
  return useQuery<{ results: Offer[]; totalCount: number; totalPages: number }>({
    queryKey: ["offers", "list", page, pageSize],
    queryFn: async () => {
      const res = await fetch(`/api/offers?page=${page}&pageSize=${pageSize}`);
      if (!res.ok) throw new Error("Failed to fetch offers");
      return res.json();
    },
  });
}

export function useOffer(id: string | null) {
  return useQuery<Offer>({
    queryKey: ["offers", id],
    queryFn: () =>
      fetch(`/api/offers/${id}`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch offer");
        return r.json();
      }),
    enabled: !!id,
  });
}

export function useCreateOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOfferRequest) =>
      fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create offer");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers"] });
    },
  });
}

export function useSubmitOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SubmitOfferRequest }) =>
      fetch(`/api/offers/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to submit offer");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers"] });
    },
  });
}

export function useValidateOffer() {
  return useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/offers/${id}/validate`, { method: "POST" }).then((r) => {
        if (!r.ok) throw new Error("Validation failed");
        return r.json();
      }),
  });
}
