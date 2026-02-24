"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useCreateOffer } from "@/hooks/use-offers";

function NewOfferForm() {
  const searchParams = useSearchParams();
  const tenderId = searchParams.get("tenderId") || "";
  const createOffer = useCreateOffer();

  const [formData, setFormData] = useState({
    tenderId,
    description: "",
    methodology: "",
    timeline: "",
    totalValue: "",
    currency: "BGN",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createOffer.mutate({
      tenderId: formData.tenderId,
      offerType: "bid",
      technicalProposal: {
        description: formData.description,
        methodology: formData.methodology,
        timeline: formData.timeline,
      },
      financialProposal: {
        totalValue: Number(formData.totalValue),
        currency: formData.currency,
      },
    });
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
        <div>
          <h1 className="text-2xl font-bold">Create New Offer</h1>
          <p className="text-sm text-muted-foreground">
            Submit a bid for a procurement tender
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Tender Reference</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="tenderId">Tender ID</Label>
              <Input
                id="tenderId"
                value={formData.tenderId}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, tenderId: e.target.value }))
                }
                placeholder="Enter the tender ID"
                required
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Technical Proposal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, description: e.target.value }))
                }
                placeholder="Describe your technical approach..."
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="methodology">Methodology</Label>
              <Textarea
                id="methodology"
                value={formData.methodology}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, methodology: e.target.value }))
                }
                placeholder="Describe your methodology..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="timeline">Timeline</Label>
              <Textarea
                id="timeline"
                value={formData.timeline}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, timeline: e.target.value }))
                }
                placeholder="Describe your proposed timeline..."
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Financial Proposal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="totalValue">Total Value</Label>
                <Input
                  id="totalValue"
                  type="number"
                  value={formData.totalValue}
                  onChange={(e) =>
                    setFormData((d) => ({ ...d, totalValue: e.target.value }))
                  }
                  placeholder="e.g. 150000"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Input
                  id="currency"
                  value={formData.currency}
                  onChange={(e) =>
                    setFormData((d) => ({ ...d, currency: e.target.value }))
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button type="submit" disabled={createOffer.isPending}>
            {createOffer.isPending ? "Creating..." : "Create Draft Offer"}
          </Button>
          <Link href="/offers">
            <Button variant="outline">Cancel</Button>
          </Link>
        </div>

        {createOffer.error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {createOffer.error instanceof Error
              ? createOffer.error.message
              : "Failed to create offer"}
          </div>
        )}

        {createOffer.isSuccess && (
          <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            Offer created successfully! You can review and submit it from the
            offers page.
          </div>
        )}
      </form>
    </div>
  );
}

export default function NewOfferPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <NewOfferForm />
    </Suspense>
  );
}
