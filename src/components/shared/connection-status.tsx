"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import type { ConfigStatus } from "@/types/api";

export function ConnectionStatus() {
  const { data, isLoading } = useQuery<ConfigStatus>({
    queryKey: ["config"],
    queryFn: () => fetch("/api/config").then((r) => r.json()),
  });

  if (isLoading) {
    return <Badge variant="outline">Checking...</Badge>;
  }

  if (!data?.configured) {
    return (
      <Badge variant="destructive">Not Configured</Badge>
    );
  }

  return <Badge variant="default">Connected</Badge>;
}
