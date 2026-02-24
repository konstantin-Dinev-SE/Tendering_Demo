"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Contract,
  CreateContractRequest,
  SignContractRequest,
  ContractPayment,
} from "@/types/contract";

export function useContracts(page = 1, pageSize = 20) {
  return useQuery<{ results: Contract[]; totalCount: number; totalPages: number }>({
    queryKey: ["contracts", "list", page, pageSize],
    queryFn: async () => {
      const res = await fetch(`/api/contracts?page=${page}&pageSize=${pageSize}`);
      if (!res.ok) throw new Error("Failed to fetch contracts");
      return res.json();
    },
  });
}

export function useContract(id: string | null) {
  return useQuery<Contract>({
    queryKey: ["contracts", id],
    queryFn: () =>
      fetch(`/api/contracts/${id}`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch contract");
        return r.json();
      }),
    enabled: !!id,
  });
}

export function useContractPayments(contractId: string | null) {
  return useQuery<ContractPayment[]>({
    queryKey: ["contracts", contractId, "payments"],
    queryFn: () =>
      fetch(`/api/contracts/${contractId}/payments`).then((r) => {
        if (!r.ok) throw new Error("Failed to fetch payments");
        return r.json();
      }),
    enabled: !!contractId,
  });
}

export function useCreateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateContractRequest) =>
      fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create contract");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useSignContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SignContractRequest }) =>
      fetch(`/api/contracts/${id}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to sign contract");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}
