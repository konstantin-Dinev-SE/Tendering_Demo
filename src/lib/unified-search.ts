import { tedClient, type TEDNotice } from "./ted-client";
import { eopClient } from "./eop-client";
import { isConfigured } from "./constants";
import type {
  UnifiedTender,
  UnifiedSearchFilters,
  UnifiedSearchResult,
} from "@/types/unified";
import type { Tender } from "@/types/tender";

function mapTEDToUnified(notice: TEDNotice): UnifiedTender {
  return {
    id: `ted_${notice.noticeId}`,
    source: "TED",
    sourceId: notice.noticeId,
    publicationNumber: notice.publicationNumber,
    title: notice.title,
    noticeType: notice.noticeType,
    procedureType: notice.procedureInfo?.type,
    publicationDate: notice.publicationDate,
    deadlineDate: notice.deadlineDate,
    country: notice.country,
    countryName: notice.countryName,
    region: notice.region,
    city: notice.town,
    cpvCodes: notice.cpvCodes,
    buyer: notice.buyerInfo
      ? {
          name: notice.buyerInfo.name || notice.buyerInfo.officialName || "",
          officialName: notice.buyerInfo.officialName,
          email: notice.buyerInfo.email,
          phone: notice.buyerInfo.phone,
          website: notice.buyerInfo.url,
        }
      : undefined,
    value: notice.value
      ? {
          amount: notice.value.estimatedTotal,
          currency: notice.value.currency,
          excludingVAT: notice.value.excludingVAT,
        }
      : undefined,
    contractType: notice.contractInfo?.type,
    contractDuration: notice.contractInfo?.duration,
    noticeUrl: notice.urls?.notice,
    documentUrls: notice.documents
      ?.map((d) => d.url)
      .filter((u): u is string => !!u),
    buyerProfileUrl: notice.urls?.buyerProfile,
    pdfLinks: notice.pdfLinks,
    signedPdfLinks: notice.signedPdfLinks,
    htmlLinks: notice.htmlLinks,
    languages: notice.languages,
    isElectronicAuction: notice.procedureInfo?.electronicAuction,
    isFrameworkAgreement: notice.procedureInfo?.framework,
  };
}

function mapCAISToUnified(tender: Tender): UnifiedTender {
  return {
    id: `cais_${tender.id}`,
    source: "CAIS_EOP",
    sourceId: tender.id,
    title: tender.title,
    description: tender.description,
    procedureType: tender.procedureType,
    publicationDate: tender.publicationDate,
    deadlineDate: tender.submissionDeadline,
    country: "BG",
    countryName: "Bulgaria",
    region: tender.region,
    cpvCodes: tender.cpvCodes?.map((code) => ({ code })),
    buyer: tender.contractingAuthority
      ? { name: tender.contractingAuthority }
      : undefined,
    value: tender.estimatedValue != null
      ? {
          amount: tender.estimatedValue,
          currency: tender.currency || "BGN",
        }
      : undefined,
    noticeUrl: `https://eop.egov.bg/tenders/${tender.id}`,
    languages: ["BG"],
  };
}

function deduplicateTenders(tenders: UnifiedTender[]): UnifiedTender[] {
  const seen = new Map<string, UnifiedTender>();

  for (const tender of tenders) {
    const cpvKey = (tender.cpvCodes || [])
      .map((c) => c.code)
      .sort()
      .join(",");
    const dateKey = tender.publicationDate?.split("T")[0] || "";
    const key = `${tender.title.toLowerCase().trim()}|${tender.country}|${dateKey}|${cpvKey}`;

    const existing = seen.get(key);
    if (existing) {
      // Prefer TED as canonical EU source
      if (tender.source === "TED") {
        seen.set(key, tender);
      }
    } else {
      seen.set(key, tender);
    }
  }

  return Array.from(seen.values());
}

export async function unifiedSearch(
  filters: UnifiedSearchFilters
): Promise<UnifiedSearchResult> {
  const sources = filters.sources || ["TED", "CAIS_EOP"];
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 20;

  const allTenders: UnifiedTender[] = [];
  const sourceStats: UnifiedSearchResult["sources"] = {};

  // ─── Pagination strategy ──────────────────────────────────
  // When merging results from multiple sources we can't simply
  // forward the same page number to each API because the combined
  // ordering may interleave items differently.
  //
  // Correct approach: ask each source for enough results to fill
  // the first N pages (page × pageSize), merge, deduplicate, sort,
  // then slice out the requested page. This is slightly over-fetch
  // but guarantees correct ordering across sources.
  // ──────────────────────────────────────────────────────────
  const fetchLimit = page * pageSize;

  // Fetch from both sources in parallel
  const promises: Promise<void>[] = [];

  if (sources.includes("TED")) {
    promises.push(
      (async () => {
        try {
          const result = await tedClient.searchNotices({
            q: filters.query,
            country: filters.countries?.join(","),
            cpvCode: filters.cpvCodes?.join(","),
            publicationDateFrom: filters.dateFrom,
            publicationDateTo: filters.dateTo,
            deadlineDateFrom: filters.deadlineFrom,
            deadlineDateTo: filters.deadlineTo,
            valueFrom: filters.minValue,
            valueTo: filters.maxValue,
            noticeType: filters.noticeType,
            procedureType: filters.procedureType,
            page: 1,
            pageSize: fetchLimit,
            sortBy: "publicationDate",
            sortOrder: "desc",
          });
          const mapped = result.results.map(mapTEDToUnified);
          allTenders.push(...mapped);
          sourceStats.ted = { count: result.totalResults };
        } catch (err) {
          const msg = err instanceof Error ? err.message : "TED search failed";
          sourceStats.ted = { count: 0, error: msg };
        }
      })()
    );
  }

  if (sources.includes("CAIS_EOP") && isConfigured()) {
    const includeBulgaria =
      !filters.countries ||
      filters.countries.length === 0 ||
      filters.countries.includes("BG");

    if (includeBulgaria) {
      promises.push(
        (async () => {
          try {
            const result = await eopClient.searchTenders({
              cpvCodes: filters.cpvCodes,
              publicationDateFrom: filters.dateFrom,
              publicationDateTo: filters.dateTo,
              minValue: filters.minValue,
              maxValue: filters.maxValue,
              procedureType: filters.procedureType
                ? [filters.procedureType]
                : undefined,
              status: ["open", "published"],
              pageSize: fetchLimit,
              pageNumber: 1,
            });
            const mapped = result.results.map(mapCAISToUnified);
            allTenders.push(...mapped);
            sourceStats.caisEop = { count: result.totalCount };
          } catch (err) {
            const msg =
              err instanceof Error ? err.message : "CAIS-EOP search failed";
            sourceStats.caisEop = { count: 0, error: msg };
          }
        })()
      );
    }
  }

  await Promise.all(promises);

  // Deduplicate (Bulgarian tenders may appear in both TED and CAIS-EOP)
  const deduplicated = deduplicateTenders(allTenders);

  // Sort by publication date (newest first)
  deduplicated.sort((a, b) => {
    const dateA = a.publicationDate || "";
    const dateB = b.publicationDate || "";
    return dateB.localeCompare(dateA);
  });

  // Slice out the requested page from the merged set
  const startIdx = (page - 1) * pageSize;
  const pageResults = deduplicated.slice(startIdx, startIdx + pageSize);

  // Total is based on deduplicated count, not raw source sums,
  // since duplicates are removed.
  const totalResults = Math.max(
    deduplicated.length,
    (sourceStats.ted?.count || 0) + (sourceStats.caisEop?.count || 0)
  );

  return {
    results: pageResults,
    totalResults,
    page,
    pageSize,
    totalPages: Math.ceil(totalResults / pageSize),
    sources: sourceStats,
  };
}
