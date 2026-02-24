"use client";

import { useQuery } from "@tanstack/react-query";
import type { UnifiedSearchFilters, UnifiedSearchResult } from "@/types/unified";

export function useUnifiedSearch(filters: UnifiedSearchFilters | null) {
  return useQuery<UnifiedSearchResult>({
    queryKey: ["unified-search", filters],
    queryFn: () =>
      fetch("/api/search", {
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
