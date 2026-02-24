"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, HandCoins, FileText, BookOpen } from "lucide-react";
import Link from "next/link";
import type { ConfigStatus } from "@/types/api";

export default function DashboardPage() {
  const { data: config } = useQuery<ConfigStatus>({
    queryKey: ["config"],
    queryFn: () => fetch("/api/config").then((r) => r.json()),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          EU (TED) &amp; Bulgarian (CAIS-EOP) Procurement Platform
        </p>
      </div>

      {!config?.configured && (
        <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
          <CardHeader>
            <CardTitle className="text-amber-700 dark:text-amber-400">
              Getting Started
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>To connect to the CAIS-EOP API, you need to:</p>
            <ol className="ml-4 list-decimal space-y-1">
              <li>Obtain a Qualified Electronic Signature (QES)</li>
              <li>
                Register on{" "}
                <code className="rounded bg-muted px-1">
                  https://testeop.uslugi.io
                </code>{" "}
                (test environment)
              </li>
              <li>Get API credentials (client_id, client_secret)</li>
              <li>
                Add them to{" "}
                <code className="rounded bg-muted px-1">.env.local</code>
              </li>
            </ol>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/tenders">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Tenders</CardTitle>
              <Search className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Search and browse public procurement opportunities
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/offers">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Offers</CardTitle>
              <HandCoins className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Create and submit bids for tenders
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/contracts">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Contracts</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Manage awarded contracts and payments
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/nomenclature">
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">CPV Browser</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Browse Common Procurement Vocabulary codes
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>About CAIS-EOP</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            CAIS-EOP is Bulgaria&apos;s Central Automated Information System for
            Electronic Public Procurement. It is the official national platform
            for electronic public procurement mandated by Bulgarian law.
          </p>
          <p>
            This client connects to the CAIS-EOP REST API to search tenders,
            submit offers, manage contracts, and more.
          </p>
          <div className="mt-4 flex gap-4 text-xs">
            <span>
              <strong>Test:</strong> testeop.uslugi.io
            </span>
            <span>
              <strong>Production:</strong> eop.egov.bg
            </span>
            <span>
              <strong>Support:</strong> 0700 17 151
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
