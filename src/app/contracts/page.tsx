"use client";

import { useState } from "react";
import { useContracts } from "@/hooks/use-contracts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ContractStatus } from "@/types/contract";

const statusVariant: Record<ContractStatus, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "secondary",
  pending_signature: "outline",
  active: "default",
  completed: "default",
  terminated: "destructive",
  amended: "outline",
};

const statusLabel: Record<ContractStatus, string> = {
  draft: "Draft",
  pending_signature: "Pending Signature",
  active: "Active",
  completed: "Completed",
  terminated: "Terminated",
  amended: "Amended",
};

export default function ContractsPage() {
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { data, isLoading, isError, error } = useContracts(page, pageSize);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Contracts</h1>
        <p className="mt-1 text-muted-foreground">
          Manage awarded contracts and track payments
        </p>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="space-y-4 py-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">Unable to load contracts</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "An error occurred"}
            </p>
            <Link href="/tenders" className="mt-4">
              <Button variant="outline">Browse Tenders</Button>
            </Link>
          </CardContent>
        </Card>
      ) : !data?.results?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No contracts yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Contracts are created after winning a tender evaluation
            </p>
            <Link href="/tenders" className="mt-4">
              <Button variant="outline">Browse Tenders</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {data.totalCount} contract{data.totalCount !== 1 && "s"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contract ID</TableHead>
                  <TableHead>Tender</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.results.map((contract) => (
                  <TableRow key={contract.id}>
                    <TableCell className="font-mono text-sm">
                      {contract.id.slice(0, 8)}…
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {contract.tenderId.slice(0, 8)}…
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[contract.status] ?? "secondary"}>
                        {statusLabel[contract.status] ?? contract.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {contract.value != null
                        ? `${contract.value.toLocaleString()} ${contract.currency || ""}`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {contract.startDate && contract.endDate
                        ? `${new Date(contract.startDate).toLocaleDateString()} – ${new Date(contract.endDate).toLocaleDateString()}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Link href={`/contracts/${contract.id}`}>
                        <Button size="sm" variant="outline">
                          View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {data.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {data.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
