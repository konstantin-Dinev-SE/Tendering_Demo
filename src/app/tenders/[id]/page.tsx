"use client";

import { use } from "react";
import { useTender, useTenderDocuments } from "@/hooks/use-tenders";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  Building,
  FileDown,
  ExternalLink,
} from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

export default function TenderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: tender, isLoading, error } = useTender(id);
  const { data: documents } = useTenderDocuments(id);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !tender) {
    return (
      <div className="space-y-4">
        <Link href="/tenders">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tenders
          </Button>
        </Link>
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error instanceof Error ? error.message : "Failed to load tender"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/tenders">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{tender.title}</h1>
          <Badge variant="secondary" className="mt-1">
            {tender.status}
          </Badge>
        </div>
        <Link href={`/offers/new?tenderId=${id}`}>
          <Button>
            <ExternalLink className="mr-2 h-4 w-4" />
            Submit Offer
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {tender.description && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">
                    Description
                  </h4>
                  <p className="mt-1 text-sm">{tender.description}</p>
                </div>
              )}

              {tender.procedureType && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">
                    Procedure Type
                  </h4>
                  <p className="mt-1 text-sm capitalize">
                    {tender.procedureType}
                  </p>
                </div>
              )}

              {tender.cpvCodes && tender.cpvCodes.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">
                    CPV Codes
                  </h4>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {tender.cpvCodes.map((code) => (
                      <Badge key={code} variant="outline">
                        {code}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {tender.region && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">
                    Region
                  </h4>
                  <p className="mt-1 text-sm">{tender.region}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {documents && documents.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-md border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {doc.type}
                          {doc.size
                            ? ` - ${(doc.size / 1024).toFixed(1)} KB`
                            : ""}
                        </p>
                      </div>
                      {doc.downloadUrl && (
                        <a href={`/api/files/${doc.id}`} download>
                          <Button variant="ghost" size="sm">
                            <FileDown className="h-4 w-4" />
                          </Button>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Key Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {tender.estimatedValue != null && (
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Estimated Value</p>
                    <p className="text-lg font-bold">
                      {tender.estimatedValue.toLocaleString()}{" "}
                      {tender.currency || "BGN"}
                    </p>
                  </div>
                </div>
              )}

              <Separator />

              {tender.contractingAuthority && (
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">
                      Contracting Authority
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {tender.contractingAuthority}
                    </p>
                  </div>
                </div>
              )}

              <Separator />

              {tender.submissionDeadline && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Submission Deadline</p>
                    <p className="text-sm text-muted-foreground">
                      {format(
                        new Date(tender.submissionDeadline),
                        "dd MMM yyyy HH:mm"
                      )}
                    </p>
                  </div>
                </div>
              )}

              {tender.publicationDate && (
                <>
                  <Separator />
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Publication Date</p>
                      <p className="text-sm text-muted-foreground">
                        {format(
                          new Date(tender.publicationDate),
                          "dd MMM yyyy"
                        )}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
