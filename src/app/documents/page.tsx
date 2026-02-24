"use client";

import { useState, useRef, useMemo } from "react";
import DOMPurify from "dompurify";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Upload,
  FileDown,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Eye,
  Download,
  Loader2,
  ShieldCheck,
  Globe,
  Info,
  FolderOpen,
} from "lucide-react";
import {
  useTEDConfig,
  useValidateNotice,
  useRenderNotice,
} from "@/hooks/use-ted";

// ─── EU language options for the TED API ─────
const EU_LANGUAGES = [
  { code: "bg", label: "Bulgarian" },
  { code: "cs", label: "Czech" },
  { code: "da", label: "Danish" },
  { code: "de", label: "German" },
  { code: "el", label: "Greek" },
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "et", label: "Estonian" },
  { code: "fi", label: "Finnish" },
  { code: "fr", label: "French" },
  { code: "ga", label: "Irish" },
  { code: "hr", label: "Croatian" },
  { code: "hu", label: "Hungarian" },
  { code: "it", label: "Italian" },
  { code: "lt", label: "Lithuanian" },
  { code: "lv", label: "Latvian" },
  { code: "mt", label: "Maltese" },
  { code: "nl", label: "Dutch" },
  { code: "pl", label: "Polish" },
  { code: "pt", label: "Portuguese" },
  { code: "ro", label: "Romanian" },
  { code: "sk", label: "Slovak" },
  { code: "sl", label: "Slovenian" },
  { code: "sv", label: "Swedish" },
] as const;

/** Render HTML safely by stripping scripts, event handlers, etc. */
function SanitizedHtml({ html }: { html: string }) {
  const clean = useMemo(
    () =>
      DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ["style", "form", "input", "iframe", "object", "embed"],
        FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover"],
      }),
    [html]
  );
  return (
    <div
      className="rounded-md border bg-white p-4 dark:bg-zinc-950"
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

// ─── Section: EOP Procurement Documents ──────

function EopDocumentsSection() {
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadId, setDownloadId] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadResult(null);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/files/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || `Upload failed (${response.status})`);
      }

      setUploadResult(
        `File "${file.name}" uploaded successfully. Blob ID: ${result.blobId}`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      // reset input so user can re-upload the same file
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <FolderOpen className="h-5 w-5" />
          Procurement Documents
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload and download procurement-related files through the CAIS-EOP
          platform. These are documents attached to your tenders, offers, and
          contracts (e.g. technical specifications, signed agreements, annexes).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upload */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4" />
              Upload Document
            </CardTitle>
            <CardDescription>
              Upload a file to the CAIS-EOP document store. You&apos;ll receive
              a Blob ID to reference it in offers or contracts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-6 transition-colors hover:border-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                Click to select a file
              </p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
            </div>

            {uploading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading…
              </div>
            )}
            {uploadResult && (
              <div className="flex items-start gap-2 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadResult}</span>
              </div>
            )}
            {uploadError && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Download */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileDown className="h-4 w-4" />
              Download Document
            </CardTitle>
            <CardDescription>
              Retrieve a previously uploaded file by its Blob ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Paste blob ID here"
                value={downloadId}
                onChange={(e) => setDownloadId(e.target.value)}
              />
              <a
                href={downloadId.trim() ? `/api/files/${downloadId.trim()}` : "#"}
                download
                className={downloadId.trim() ? "" : "pointer-events-none opacity-50"}
              >
                <Button disabled={!downloadId.trim()}>
                  <FileDown className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </a>
            </div>
            <p className="text-xs text-muted-foreground">
              Blob IDs are returned after uploading a document or found in
              tender/offer/contract detail pages.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

// ─── Section: TED Notice Tools ───────────────

function TedNoticeToolsSection() {
  const { data: tedConfig } = useTEDConfig();
  const validateMutation = useValidateNotice();
  const renderMutation = useRenderNotice();

  const [publicationNumber, setPublicationNumber] = useState("");
  const [noticeXml, setNoticeXml] = useState("");
  const [renderFormat, setRenderFormat] = useState<"html" | "pdf">("html");
  const [language, setLanguage] = useState("en");

  const canSubmit = !!(publicationNumber.trim() || noticeXml.trim());
  const hasApiKey = tedConfig?.hasApiKey ?? false;

  function handleValidate() {
    const payload: { publicationNumber?: string; xml?: string; language: string } = { language };
    if (publicationNumber.trim()) {
      payload.publicationNumber = publicationNumber.trim();
    } else if (noticeXml.trim()) {
      payload.xml = noticeXml.trim();
    }
    validateMutation.mutate(payload);
  }

  function handleRender() {
    const payload: {
      publicationNumber?: string;
      xml?: string;
      format: "html" | "pdf";
      language: string;
    } = { format: renderFormat, language };
    if (publicationNumber.trim()) {
      payload.publicationNumber = publicationNumber.trim();
    } else if (noticeXml.trim()) {
      payload.xml = noticeXml.trim();
    }
    renderMutation.mutate(payload);
  }

  function downloadPdf() {
    if (renderMutation.data?.format !== "pdf") return;
    const byteChars = atob(renderMutation.data.content);
    const byteArray = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteArray[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([byteArray], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${publicationNumber || "notice"}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Globe className="h-5 w-5" />
          TED Notice Tools
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Validate and visualize EU procurement notices published on{" "}
          <a
            href="https://ted.europa.eu"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            TED (Tenders Electronic Daily)
          </a>
          . Enter a publication number (e.g.{" "}
          <code className="rounded bg-muted px-1 text-xs">123456-2026</code>)
          or paste raw eForms XML to validate compliance or render the notice
          into a readable format.
        </p>
      </div>

      {/* eForms compatibility warning */}
      <Card className="border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30">
        <CardContent className="flex items-start gap-3 py-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
          <div className="text-sm">
            <p>
              <strong>eForms XML Required:</strong> Validate &amp; Visualise
              only work with <strong>eForms-format notices</strong> (published
              after November 2022). Older TED R2.0.9 notices (2007–2022) can
              be <strong>downloaded</strong> but cannot be validated or
              visualised using the TED v3 APIs.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* API key status */}
      {tedConfig && !hasApiKey && (
        <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
          <CardContent className="flex items-start gap-3 py-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="text-sm">
              <p>
                <strong>TED API key not configured.</strong> Validation &amp;
                Visualisation require an API key from the{" "}
                <a
                  href="https://developer.ted.europa.eu/home"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  TED Developer Portal
                </a>
                .
              </p>
              <p className="mt-1 text-muted-foreground">
                Set <code className="rounded bg-muted px-1">TED_API_KEY</code>{" "}
                in the <a href="/settings" className="underline">Settings</a>{" "}
                page. Direct downloads (HTML/PDF/XML) still work without a key.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notice input card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4" />
            Notice Input
          </CardTitle>
          <CardDescription>
            Provide a notice by its TED publication number or paste XML directly.
            Choose a language for labels and content rendering.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pubNumber">Publication Number</Label>
              <Input
                id="pubNumber"
                placeholder="e.g. 123456-2026"
                value={publicationNumber}
                onChange={(e) => setPublicationNumber(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger id="language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EU_LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.code.toUpperCase()} — {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Controls the language of rendered labels and content.
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-x-0 top-1/2 border-t" />
            <div className="relative flex justify-center">
              <span className="bg-card px-2 text-xs text-muted-foreground">
                OR upload/paste XML
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="noticeXml">Notice XML</Label>
            <div className="space-y-3">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  const input = document.createElement("input");
                  input.type = "file";
                  input.accept = ".xml,text/xml,application/xml";
                  input.onchange = async (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) {
                      const text = await file.text();
                      setNoticeXml(text);
                    }
                  };
                  input.click();
                }}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload XML File
              </Button>
              <Textarea
                id="noticeXml"
                placeholder="<ContractNotice> … </ContractNotice>"
                className="min-h-[100px] font-mono text-xs"
                value={noticeXml}
                onChange={(e) => setNoticeXml(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action tabs */}
      <Tabs defaultValue="download" className="space-y-4">
        <TabsList>
          <TabsTrigger value="download" className="gap-2">
            <Download className="h-4 w-4" /> Download
          </TabsTrigger>
          <TabsTrigger value="visualise" className="gap-2" disabled={!hasApiKey}>
            <Eye className="h-4 w-4" /> Visualise
          </TabsTrigger>
          <TabsTrigger value="validate" className="gap-2" disabled={!hasApiKey}>
            <ShieldCheck className="h-4 w-4" /> Validate
          </TabsTrigger>
        </TabsList>

        {/* ── Download (no API key needed) ──── */}
        <TabsContent value="download">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Download className="h-4 w-4" />
                Direct Download
              </CardTitle>
              <CardDescription>
                Download a published notice directly from TED in various
                formats. No API key required.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {publicationNumber.trim() ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const url = `/api/ted/notice?id=${encodeURIComponent(publicationNumber.trim())}&format=html&lang=${language}`;
                      const response = await fetch(url);
                      const blob = await response.blob();
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(blob);
                      a.download = `${publicationNumber.trim()}.html`;
                      a.click();
                      URL.revokeObjectURL(a.href);
                    }}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    HTML
                  </Button>
                  <Button variant="outline" asChild>
                    <a
                      href={`/api/ted/notice?id=${encodeURIComponent(publicationNumber.trim())}&format=pdf&lang=${language}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      PDF
                    </a>
                  </Button>
                  <Button variant="outline" asChild>
                    <a
                      href={`/api/ted/notice?id=${encodeURIComponent(publicationNumber.trim())}&format=pdfs&lang=${language}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      Signed PDF
                    </a>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const url = `/api/ted/notice?id=${encodeURIComponent(publicationNumber.trim())}&format=xml`;
                      const response = await fetch(url);
                      const blob = await response.blob();
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(blob);
                      a.download = `${publicationNumber.trim()}.xml`;
                      a.click();
                      URL.revokeObjectURL(a.href);
                    }}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    XML
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                  <Info className="h-4 w-4 shrink-0" />
                  Enter a publication number above to enable downloads.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Visualise (requires API key) ──── */}
        <TabsContent value="visualise">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Eye className="h-4 w-4" />
                Notice Visualisation
              </CardTitle>
              <CardDescription>
                Render an eForms notice into a human-readable HTML page or
                downloadable PDF using TED&apos;s official viewer templates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex rounded-md border">
                  <Button
                    variant={renderFormat === "html" ? "default" : "ghost"}
                    size="sm"
                    className="rounded-r-none"
                    onClick={() => setRenderFormat("html")}
                  >
                    HTML
                  </Button>
                  <Button
                    variant={renderFormat === "pdf" ? "default" : "ghost"}
                    size="sm"
                    className="rounded-l-none"
                    onClick={() => setRenderFormat("pdf")}
                  >
                    PDF
                  </Button>
                </div>

                <Button
                  onClick={handleRender}
                  disabled={!canSubmit || renderMutation.isPending}
                >
                  {renderMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Render Notice
                </Button>
              </div>

              {renderMutation.error && (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{renderMutation.error.message}</span>
                </div>
              )}

              {renderMutation.data && (
                <div className="space-y-2">
                  {renderMutation.data.format === "html" ? (
                    <SanitizedHtml html={renderMutation.data.content} />
                  ) : (
                    <div className="flex items-center gap-3 rounded-md border bg-muted/50 p-4">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <span className="text-sm">PDF rendered successfully.</span>
                      <Button variant="outline" size="sm" onClick={downloadPdf}>
                        <Download className="mr-2 h-4 w-4" />
                        Download PDF
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Validate (requires API key) ───── */}
        <TabsContent value="validate">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4" />
                Notice Validation
              </CardTitle>
              <CardDescription>
                Check an eForms notice against TED&apos;s Central Validation
                Service (CVS). This verifies schema compliance, required fields,
                CPV codes, and business rules before submission.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={handleValidate}
                disabled={!canSubmit || validateMutation.isPending}
              >
                {validateMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Validate Notice
              </Button>

              {validateMutation.error && (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{validateMutation.error.message}</span>
                </div>
              )}

              {validateMutation.data && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    {validateMutation.data.status === "VALID" ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                        <Badge className="bg-green-600 text-white">
                          VALID
                        </Badge>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-red-600" />
                        <Badge className="bg-red-600 text-white">
                          VALIDATION FAILED
                        </Badge>
                      </>
                    )}
                  </div>

                  {validateMutation.data.errors.length > 0 && (
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-red-700">
                        Errors ({validateMutation.data.errors.length})
                      </h4>
                      <ul className="space-y-1 text-sm">
                        {validateMutation.data.errors.map(
                          (e: { field: string; message: string }, i: number) => (
                            <li
                              key={i}
                              className="rounded border border-red-200 bg-red-50 px-3 py-2 dark:border-red-900 dark:bg-red-950"
                            >
                              <code className="text-xs font-semibold">
                                {e.field}
                              </code>
                              : {e.message}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  {validateMutation.data.warnings.length > 0 && (
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-amber-700">
                        Warnings ({validateMutation.data.warnings.length})
                      </h4>
                      <ul className="space-y-1 text-sm">
                        {validateMutation.data.warnings.map(
                          (w: { field: string; message: string }, i: number) => (
                            <li
                              key={i}
                              className="rounded border border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-900 dark:bg-amber-950"
                            >
                              <code className="text-xs font-semibold">
                                {w.field}
                              </code>
                              : {w.message}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </section>
  );
}

// ─── Main Page ───────────────────────────────

export default function DocumentsPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold">Documents &amp; Tools</h1>
        <p className="mt-1 text-muted-foreground">
          Manage procurement files and work with EU public procurement notices.
        </p>
      </div>

      <EopDocumentsSection />

      <div className="border-t" />

      <TedNoticeToolsSection />
    </div>
  );
}
