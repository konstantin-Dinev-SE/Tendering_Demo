"use client";

import { use } from "react";
import { useContract, useContractPayments } from "@/hooks/use-contracts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Calendar, DollarSign } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

export default function ContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: contract, isLoading, error } = useContract(id);
  const { data: payments } = useContractPayments(id);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="space-y-4">
        <Link href="/contracts">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Contracts
          </Button>
        </Link>
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error instanceof Error ? error.message : "Failed to load contract"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/contracts">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Contract {contract.id}</h1>
          <Badge variant="secondary" className="mt-1">
            {contract.status}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Contract Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {contract.value != null && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="font-medium">Value: </span>
                  {contract.value.toLocaleString()}{" "}
                  {contract.currency || "BGN"}
                </div>
              </div>
            )}
            {contract.startDate && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="font-medium">Start: </span>
                  {format(new Date(contract.startDate), "dd MMM yyyy")}
                </div>
              </div>
            )}
            {contract.endDate && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="font-medium">End: </span>
                  {format(new Date(contract.endDate), "dd MMM yyyy")}
                </div>
              </div>
            )}
            {contract.paymentTerms && (
              <div>
                <span className="font-medium">Payment Terms: </span>
                {contract.paymentTerms}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>References</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="font-medium">Tender: </span>
              <Link
                href={`/tenders/${contract.tenderId}`}
                className="text-primary underline"
              >
                {contract.tenderId}
              </Link>
            </div>
            <Separator />
            <div>
              <span className="font-medium">Offer: </span>
              <Link
                href={`/offers/${contract.offerId}`}
                className="text-primary underline"
              >
                {contract.offerId}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {payments && payments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-sm">
                      {payment.invoiceNumber}
                    </TableCell>
                    <TableCell>{payment.description}</TableCell>
                    <TableCell>
                      {payment.amount.toLocaleString()} BGN
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{payment.status}</Badge>
                    </TableCell>
                    <TableCell>
                      {payment.paidAt
                        ? format(new Date(payment.paidAt), "dd MMM yyyy")
                        : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
