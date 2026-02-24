"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  TEDValidationResult,
  TEDRenderResult,
} from "@/lib/ted-client";

// ─── TED Config ───────────────────────────────

export interface TEDConfigStatus {
  hasApiKey: boolean;
  searchAvailable: boolean;
  validationAvailable: boolean;
  visualisationAvailable: boolean;
}

export function useTEDConfig() {
  return useQuery<TEDConfigStatus>({
    queryKey: ["ted-config"],
    queryFn: () => fetch("/api/ted/config").then((r) => r.json()),
  });
}

// ─── Validation ───────────────────────────────

export function useValidateNotice() {
  return useMutation<
    TEDValidationResult,
    Error,
    { xml?: string; publicationNumber?: string; language?: string }
  >({
    mutationFn: async (body) => {
      const res = await fetch("/api/ted/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Validation request failed" }));
        throw new Error(err.error || "Validation request failed");
      }
      return res.json();
    },
  });
}

// ─── Visualisation (render) ───────────────────

export function useRenderNotice() {
  return useMutation<
    TEDRenderResult,
    Error,
    { xml?: string; publicationNumber?: string; format?: "html" | "pdf"; language?: string }
  >({
    mutationFn: async (body) => {
      const res = await fetch("/api/ted/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Render request failed" }));
        throw new Error(err.error || "Render request failed");
      }
      return res.json();
    },
  });
}
