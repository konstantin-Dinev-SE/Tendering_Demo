"use client";

import { useQuery } from "@tanstack/react-query";
import type { CPVCode, ProcedureType } from "@/types/nomenclature";

export function useCPVCodes(search?: string) {
  return useQuery<CPVCode[]>({
    queryKey: ["nomenclature", "cpv", search],
    queryFn: () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : "";
      return fetch(`/api/nomenclature/cpv${params}`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch CPV codes");
        return r.json();
      });
    },
  });
}

export function useProcedureTypes() {
  return useQuery<ProcedureType[]>({
    queryKey: ["nomenclature", "procedures"],
    queryFn: () =>
      fetch("/api/nomenclature/procedures").then((r) => {
        if (!r.ok) throw new Error("Failed to fetch procedure types");
        return r.json();
      }),
    staleTime: 24 * 60 * 60 * 1000, // cache for 24h
  });
}
