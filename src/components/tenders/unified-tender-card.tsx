"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  DollarSign,
  Building,
  Globe,
  ExternalLink,
  Eye,
  Download,
  FileText,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { format } from "date-fns";
import type { UnifiedTender } from "@/types/unified";

const sourceColors: Record<string, string> = {
  TED: "bg-blue-600 text-white",
  CAIS_EOP: "bg-green-700 text-white",
};

/**
 * Map TED 3-letter language codes to 2-letter ISO 639-1 codes used in URLs.
 * TED links use 2-letter path segments: /bg/, /en/, /fr/ etc.
 */
const TED_LANG_TO_ISO2: Record<string, string> = {
  BUL: "bg", CES: "cs", DAN: "da", DEU: "de", ELL: "el", ENG: "en",
  SPA: "es", EST: "et", FIN: "fi", FRA: "fr", GLE: "ga", HRV: "hr",
  HUN: "hu", ITA: "it", LIT: "lt", LAV: "lv", MLT: "mt", NLD: "nl",
  POL: "pl", POR: "pt", RON: "ro", SLK: "sk", SLV: "sl", SWE: "sv",
};

/** Human-readable language names */
const LANG_NAMES: Record<string, string> = {
  BUL: "Bulgarian", CES: "Czech", DAN: "Danish", DEU: "German",
  ELL: "Greek", ENG: "English", SPA: "Spanish", EST: "Estonian",
  FIN: "Finnish", FRA: "French", GLE: "Irish", HRV: "Croatian",
  HUN: "Hungarian", ITA: "Italian", LIT: "Lithuanian", LAV: "Latvian",
  MLT: "Maltese", NLD: "Dutch", POL: "Polish", POR: "Portuguese",
  RON: "Romanian", SLK: "Slovak", SLV: "Slovenian", SWE: "Swedish",
};

interface UnifiedTenderCardProps {
  tender: UnifiedTender;
}

export function UnifiedTenderCard({ tender }: UnifiedTenderCardProps) {
  const [showPdfMenu, setShowPdfMenu] = useState(false);

  const detailUrl =
    tender.source === "TED"
      ? tender.noticeUrl
      : `/tenders/${tender.sourceId}`;

  const isExternal = tender.source === "TED";
  const pubNumber = tender.publicationNumber;

  const pdfLangs = tender.pdfLinks ? Object.keys(tender.pdfLinks).sort() : [];
  const signedPdfLangs = tender.signedPdfLinks
    ? Object.keys(tender.signedPdfLinks).sort()
    : [];

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <a
            href={detailUrl || "#"}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="hover:underline"
          >
            <CardTitle className="text-base leading-tight">
              {tender.title || "Untitled Tender"}
            </CardTitle>
          </a>
          <div className="flex shrink-0 items-center gap-1">
            <Badge className={sourceColors[tender.source]} variant="secondary">
              {tender.source === "TED" ? "EU/TED" : "BG/EOP"}
            </Badge>
            {isExternal && detailUrl && (
              <a
                href={detailUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open on TED Europa"
              >
                <ExternalLink className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
              </a>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {tender.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {tender.description}
          </p>
        )}

        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          {tender.value?.amount != null && (
            <span className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              {tender.value.amount.toLocaleString()}{" "}
              {tender.value.currency || "EUR"}
            </span>
          )}
          {tender.buyer?.name && (
            <span className="flex items-center gap-1">
              <Building className="h-3 w-3" />
              {tender.buyer.name}
            </span>
          )}
          {tender.country && (
            <span className="flex items-center gap-1">
              <Globe className="h-3 w-3" />
              {tender.countryName || tender.country}
              {tender.city ? `, ${tender.city}` : ""}
            </span>
          )}
          {tender.deadlineDate && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Deadline:{" "}
              {format(new Date(tender.deadlineDate), "dd MMM yyyy")}
            </span>
          )}
        </div>

        {tender.cpvCodes && tender.cpvCodes.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tender.cpvCodes.slice(0, 5).map((cpv) => (
              <Badge key={cpv.code} variant="outline" className="text-xs">
                {cpv.code}
                {cpv.description ? ` - ${cpv.description}` : ""}
              </Badge>
            ))}
            {tender.cpvCodes.length > 5 && (
              <Badge variant="outline" className="text-xs">
                +{tender.cpvCodes.length - 5} more
              </Badge>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {tender.noticeType && (
            <Badge variant="secondary" className="text-xs">
              {tender.noticeType.replace(/_/g, " ")}
            </Badge>
          )}
          {tender.procedureType && (
            <Badge variant="secondary" className="text-xs">
              {tender.procedureType.replace(/_/g, " ")}
            </Badge>
          )}
          {tender.contractType && (
            <Badge variant="secondary" className="text-xs">
              {tender.contractType}
            </Badge>
          )}
        </div>

        {/* TED quick-action links */}
        {tender.source === "TED" && pubNumber && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-2">
            <a
              href={detailUrl || `https://ted.europa.eu/en/notice/-/detail/${encodeURIComponent(pubNumber)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Eye className="h-3 w-3" /> View
            </a>

            {/* PDF dropdown with all languages */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowPdfMenu(!showPdfMenu)}
                className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Download className="h-3 w-3" /> PDF <ChevronDown className="h-3 w-3" />
              </button>
              {showPdfMenu && (
                <div
                  className="absolute left-0 top-full z-50 mt-1 w-56 rounded-md border bg-popover p-1 shadow-lg"
                  onMouseLeave={() => setShowPdfMenu(false)}
                >
                  {/* Signed PDF section */}
                  {signedPdfLangs.length > 0 && (
                    <>
                      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" /> Official Signed PDF
                      </div>
                      {signedPdfLangs.map((lang) => {
                        const iso2 = TED_LANG_TO_ISO2[lang] || lang.toLowerCase();
                        return (
                          <a
                            key={`pdfs-${lang}`}
                            href={`/api/ted/notice?id=${encodeURIComponent(pubNumber)}&format=pdfs&lang=${iso2}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted transition-colors"
                          >
                            <span className="w-5 font-mono uppercase text-muted-foreground">{iso2}</span>
                            <span>{LANG_NAMES[lang] || lang}</span>
                          </a>
                        );
                      })}
                      {pdfLangs.length > 0 && (
                        <div className="my-1 border-t" />
                      )}
                    </>
                  )}
                  {/* Regular PDF section */}
                  {pdfLangs.length > 0 && (
                    <>
                      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground flex items-center gap-1">
                        <Download className="h-3 w-3" /> PDF
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {pdfLangs.map((lang) => {
                          const iso2 = TED_LANG_TO_ISO2[lang] || lang.toLowerCase();
                          return (
                            <a
                              key={`pdf-${lang}`}
                              href={`/api/ted/notice?id=${encodeURIComponent(pubNumber)}&format=pdf&lang=${iso2}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted transition-colors"
                            >
                              <span className="w-5 font-mono uppercase text-muted-foreground">{iso2}</span>
                              <span>{LANG_NAMES[lang] || lang}</span>
                            </a>
                          );
                        })}
                      </div>
                    </>
                  )}
                  {pdfLangs.length === 0 && signedPdfLangs.length === 0 && (
                    <a
                      href={`/api/ted/notice?id=${encodeURIComponent(pubNumber)}&format=pdf&lang=en`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted transition-colors"
                    >
                      <span className="w-5 font-mono uppercase text-muted-foreground">en</span>
                      <span>English (default)</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            <a
              href={`/api/ted/notice?id=${encodeURIComponent(pubNumber)}&format=xml`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <FileText className="h-3 w-3" /> XML
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
