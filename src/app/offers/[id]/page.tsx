"use client";

import { use } from "react";
import { useOffer, useValidateOffer } from "@/hooks/use-offers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CheckCircle, Send } from "lucide-react";
import Link from "next/link";

const statusColors: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800",
  validated: "bg-blue-100 text-blue-800",
  submitted: "bg-green-100 text-green-800",
  accepted: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  withdrawn: "bg-gray-100 text-gray-800",
};

export default function OfferDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: offer, isLoading, error } = useOffer(id);
  const validateOffer = useValidateOffer();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !offer) {
    return (
      <div className="space-y-4">
        <Link href="/offers">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Offers
          </Button>
        </Link>
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error instanceof Error ? error.message : "Failed to load offer"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/offers">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Offer {offer.id}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge
              className={statusColors[offer.status] || ""}
              variant="secondary"
            >
              {offer.status}
            </Badge>
            <span className="text-sm text-muted-foreground">
              for Tender {offer.tenderId}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {offer.technicalProposal && (
          <Card>
            <CardHeader>
              <CardTitle>Technical Proposal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {offer.technicalProposal.description && (
                <div>
                  <h4 className="font-medium text-muted-foreground">
                    Description
                  </h4>
                  <p>{offer.technicalProposal.description}</p>
                </div>
              )}
              {offer.technicalProposal.methodology && (
                <div>
                  <h4 className="font-medium text-muted-foreground">
                    Methodology
                  </h4>
                  <p>{offer.technicalProposal.methodology}</p>
                </div>
              )}
              {offer.technicalProposal.timeline && (
                <div>
                  <h4 className="font-medium text-muted-foreground">
                    Timeline
                  </h4>
                  <p>{offer.technicalProposal.timeline}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {offer.financialProposal && (
          <Card>
            <CardHeader>
              <CardTitle>Financial Proposal</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {offer.financialProposal.totalValue.toLocaleString()}{" "}
                {offer.financialProposal.currency}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {offer.status === "draft" && (
        <div className="flex gap-2">
          <Button
            onClick={() => validateOffer.mutate(id)}
            disabled={validateOffer.isPending}
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            {validateOffer.isPending ? "Validating..." : "Validate"}
          </Button>
          <Button
            variant="default"
            disabled
            title="Digital signature integration required"
          >
            <Send className="mr-2 h-4 w-4" />
            Submit Offer (signature required)
          </Button>
          <p className="self-center text-xs text-muted-foreground">
            Validate first, then sign digitally to submit.
          </p>
        </div>
      )}
    </div>
  );
}
