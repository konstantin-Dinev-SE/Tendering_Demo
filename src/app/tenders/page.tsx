"use client";

import { useState } from "react";
import { UnifiedTenderCard } from "@/components/tenders/unified-tender-card";
import { useUnifiedSearch } from "@/hooks/use-unified-search";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Globe,
} from "lucide-react";
import type { UnifiedSearchFilters, TenderSource } from "@/types/unified";

const COUNTRY_OPTIONS = [
  { value: "AT", label: "Austria" },
  { value: "BE", label: "Belgium" },
  { value: "BG", label: "Bulgaria" },
  { value: "HR", label: "Croatia" },
  { value: "CY", label: "Cyprus" },
  { value: "CZ", label: "Czech Republic" },
  { value: "DK", label: "Denmark" },
  { value: "EE", label: "Estonia" },
  { value: "FI", label: "Finland" },
  { value: "FR", label: "France" },
  { value: "DE", label: "Germany" },
  { value: "GR", label: "Greece" },
  { value: "HU", label: "Hungary" },
  { value: "IE", label: "Ireland" },
  { value: "IT", label: "Italy" },
  { value: "LV", label: "Latvia" },
  { value: "LT", label: "Lithuania" },
  { value: "LU", label: "Luxembourg" },
  { value: "MT", label: "Malta" },
  { value: "NL", label: "Netherlands" },
  { value: "PL", label: "Poland" },
  { value: "PT", label: "Portugal" },
  { value: "RO", label: "Romania" },
  { value: "SK", label: "Slovakia" },
  { value: "SI", label: "Slovenia" },
  { value: "ES", label: "Spain" },
  { value: "SE", label: "Sweden" },
  // EEA / Candidate
  { value: "NO", label: "Norway" },
  { value: "IS", label: "Iceland" },
  { value: "CH", label: "Switzerland" },
  { value: "GB", label: "United Kingdom" },
];

const NOTICE_TYPES = [
  { value: "CONTRACT_NOTICE", label: "Contract Notice" },
  { value: "CONTRACT_AWARD", label: "Contract Award" },
  { value: "PRIOR_INFORMATION", label: "Prior Information" },
  { value: "MODIFICATION", label: "Modification" },
  { value: "CORRIGENDUM", label: "Corrigendum" },
];

/** TED v3 supported PR values (from live testing against the API) */
const PROCEDURE_TYPES = [
  { value: "open", label: "Open" },
  { value: "restricted", label: "Restricted" },
  { value: "neg-w-call", label: "Negotiated with call" },
  { value: "neg-wo-call", label: "Negotiated without call" },
  { value: "comp-dial", label: "Competitive Dialogue" },
  { value: "innovation", label: "Innovation Partnership" },
  { value: "oth-single", label: "Other (single stage)" },
  { value: "oth-mult", label: "Other (multi stage)" },
];

export default function TendersPage() {
  const [filters, setFilters] = useState<UnifiedSearchFilters | null>(null);
  const { data, isLoading, error } = useUnifiedSearch(filters);

  // Form state
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [cpvCodes, setCpvCodes] = useState("");
  const [noticeType, setNoticeType] = useState("");
  const [procedureType, setProcedureType] = useState("");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [deadlineFrom, setDeadlineFrom] = useState("");
  const [pageSize, setPageSize] = useState("20");
  const [selectedSources, setSelectedSources] = useState<TenderSource[]>([
    "TED",
    "CAIS_EOP",
  ]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const f: UnifiedSearchFilters = {
      page: 1,
      pageSize: Number(pageSize) || 20,
      sources: selectedSources,
    };

    if (query.trim()) f.query = query.trim();
    if (country) f.countries = [country];
    if (cpvCodes.trim()) {
      f.cpvCodes = cpvCodes
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
    }
    if (noticeType) f.noticeType = noticeType;
    if (procedureType) f.procedureType = procedureType;
    if (minValue) f.minValue = Number(minValue);
    if (maxValue) f.maxValue = Number(maxValue);
    if (dateFrom) f.dateFrom = dateFrom;
    if (dateTo) f.dateTo = dateTo;
    if (deadlineFrom) f.deadlineFrom = deadlineFrom;

    setFilters(f);
  }

  function handleReset() {
    setQuery("");
    setCountry("");
    setCpvCodes("");
    setNoticeType("");
    setProcedureType("");
    setMinValue("");
    setMaxValue("");
    setDateFrom("");
    setDateTo("");
    setDeadlineFrom("");
    setPageSize("20");
    setSelectedSources(["TED", "CAIS_EOP"]);
    setFilters(null);
  }

  function handlePageChange(page: number) {
    if (filters) {
      setFilters({ ...filters, page });
    }
  }

  function toggleSource(source: TenderSource) {
    setSelectedSources((prev) =>
      prev.includes(source)
        ? prev.filter((s) => s !== source)
        : [...prev, source]
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Tender Search</h1>
        <p className="mt-1 text-muted-foreground">
          Search EU-wide (TED) and Bulgarian (CAIS-EOP) procurement
          opportunities
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Unified Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Sources toggle */}
            <div className="space-y-2">
              <Label>Data Sources</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={
                    selectedSources.includes("TED") ? "default" : "outline"
                  }
                  onClick={() => toggleSource("TED")}
                >
                  EU / TED
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={
                    selectedSources.includes("CAIS_EOP")
                      ? "default"
                      : "outline"
                  }
                  onClick={() => toggleSource("CAIS_EOP")}
                >
                  Bulgaria / CAIS-EOP
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                <Label htmlFor="query">Search Query</Label>
                <Input
                  id="query"
                  placeholder='e.g. "IT services", "construction", "medical equipment"'
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any country" />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cpvCodes">CPV Codes</Label>
                <Input
                  id="cpvCodes"
                  placeholder="e.g. 72000000, 45000000"
                  value={cpvCodes}
                  onChange={(e) => setCpvCodes(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Comma-separated codes
                </p>
              </div>

              <div className="space-y-2">
                <Label>Notice Type</Label>
                <Select value={noticeType} onValueChange={setNoticeType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any type" />
                  </SelectTrigger>
                  <SelectContent>
                    {NOTICE_TYPES.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  CAIS-EOP only (TED does not support this filter)
                </p>
              </div>

              <div className="space-y-2">
                <Label>Procedure Type</Label>
                <Select value={procedureType} onValueChange={setProcedureType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any procedure" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROCEDURE_TYPES.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="minValue">Min Value (EUR)</Label>
                <Input
                  id="minValue"
                  type="number"
                  placeholder="e.g. 50000"
                  value={minValue}
                  onChange={(e) => setMinValue(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxValue">Max Value (EUR)</Label>
                <Input
                  id="maxValue"
                  type="number"
                  placeholder="e.g. 1000000"
                  value={maxValue}
                  onChange={(e) => setMaxValue(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateFrom">Published From</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateTo">Published To</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="deadlineFrom">Deadline After</Label>
                <Input
                  id="deadlineFrom"
                  type="date"
                  value={deadlineFrom}
                  onChange={(e) => setDeadlineFrom(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Results per page</Label>
                <Select value={pageSize} onValueChange={setPageSize}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={isLoading}>
                <Search className="mr-2 h-4 w-4" />
                {isLoading ? "Searching..." : "Search"}
              </Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error instanceof Error ? error.message : "Search failed"}
        </div>
      )}

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>
                {data.totalResults} result
                {data.totalResults !== 1 ? "s" : ""}
              </span>
              {data.sources.ted && (
                <Badge variant="outline" className="text-xs">
                  TED: {data.sources.ted.count}
                  {data.sources.ted.error && " (error)"}
                </Badge>
              )}
              {data.sources.caisEop && (
                <Badge variant="outline" className="text-xs">
                  CAIS-EOP: {data.sources.caisEop.count}
                  {data.sources.caisEop.error && " (error)"}
                </Badge>
              )}
            </div>
            <span>
              Page {data.page} of {data.totalPages || 1}
            </span>
          </div>

          {/* Source errors */}
          {data.sources.ted?.error && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
              TED API: {data.sources.ted.error}
            </div>
          )}
          {data.sources.caisEop?.error && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
              CAIS-EOP: {data.sources.caisEop.error}
            </div>
          )}

          <div className="space-y-4">
            {data.results.map((tender) => (
              <UnifiedTenderCard key={tender.id} tender={tender} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={data.page <= 1}
                onClick={() => handlePageChange(data.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                {data.page} / {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={data.page >= data.totalPages}
                onClick={() => handlePageChange(data.page + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}

      {!filters && !isLoading && (
        <div className="py-12 text-center text-muted-foreground">
          <Globe className="mx-auto mb-4 h-12 w-12" />
          <p>
            Search across EU (TED) and Bulgarian (CAIS-EOP) procurement
            opportunities
          </p>
          <p className="mt-1 text-xs">
            TED requires no authentication. CAIS-EOP requires API credentials in
            .env.local
          </p>
        </div>
      )}

      {data && data.results.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          No tenders found matching your criteria. Try adjusting the filters.
        </div>
      )}
    </div>
  );
}
