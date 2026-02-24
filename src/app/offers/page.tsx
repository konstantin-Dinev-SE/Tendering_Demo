"use client";

import { useState } from "react";
import { useOffers } from "@/hooks/use-offers";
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
import { HandCoins, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { OfferStatus } from "@/types/offer";

const statusVariant: Record<OfferStatus, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "secondary",
  validated: "outline",
  submitted: "default",
  accepted: "default",
  rejected: "destructive",
  withdrawn: "secondary",
};

const statusLabel: Record<OfferStatus, string> = {
  draft: "Draft",
  validated: "Validated",
  submitted: "Submitted",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export default function OffersPage() {
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { data, isLoading, isError, error } = useOffers(page, pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Offers</h1>
          <p className="mt-1 text-muted-foreground">
            Manage your tender offers and bids
          </p>
        </div>
        <Link href="/offers/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Offer
          </Button>
        </Link>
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
            <HandCoins className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">Unable to load offers</h3>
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
            <HandCoins className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No offers yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Find a tender and create your first offer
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
              {data.totalCount} offer{data.totalCount !== 1 && "s"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Offer ID</TableHead>
                  <TableHead>Tender</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.results.map((offer) => (
                  <TableRow key={offer.id}>
                    <TableCell className="font-mono text-sm">
                      {offer.id.slice(0, 8)}…
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {offer.tenderId.slice(0, 8)}…
                    </TableCell>
                    <TableCell className="text-sm">
                      {offer.offerType}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[offer.status] ?? "secondary"}>
                        {statusLabel[offer.status] ?? offer.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {offer.financialProposal
                        ? `${offer.financialProposal.totalValue.toLocaleString()} ${offer.financialProposal.currency}`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {offer.submittedAt
                        ? new Date(offer.submittedAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Link href={`/offers/${offer.id}`}>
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
