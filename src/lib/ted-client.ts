const TED_API_BASE = "https://api.ted.europa.eu/v3";
const TED_SITE_BASE = "https://ted.europa.eu";
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

/** TED 3-letter language codes → ISO 639-1 2-letter codes */
const TED_LANG_TO_ISO2: Record<string, string> = {
  BUL: "bg", CES: "cs", DAN: "da", DEU: "de", ELL: "el", ENG: "en",
  SPA: "es", EST: "et", FIN: "fi", FRA: "fr", GLE: "ga", HRV: "hr",
  HUN: "hu", ITA: "it", LIT: "lt", LAV: "lv", MLT: "mt", NLD: "nl",
  POL: "pl", POR: "pt", RON: "ro", SLK: "sk", SLV: "sl", SWE: "sv",
};

/**
 * Clean XML for use with TED APIs:
 *  - Strip Unicode BOM (\uFEFF) that browsers inject when copying
 *  - Trim leading whitespace before <?xml declaration
 *  - Normalize line endings
 *
 * The TED API rejects XML with anything before the prolog, returning:
 *   "Content is not allowed in prolog."
 */
function sanitizeXml(xml: string): string {
  // Remove BOM (can appear at start when copied from browser)
  let cleaned = xml.replace(/^\uFEFF/, "");
  // Strip any whitespace / invisible chars before <?xml or <
  cleaned = cleaned.replace(/^[\s\r\n]+(?=<)/, "");
  // Normalize line endings
  cleaned = cleaned.replace(/\r\n/g, "\n");
  return cleaned;
}

// ──────────────────────────────────────────────
// Fair Usage Policy — https://ted.europa.eu/en/simap/api
//   - 600 visualizations/downloads per 6 minutes from a single IP
//   - 700 HTTP requests in the last minute
//   - 3 concurrent bulk downloads
//
// We enforce a simple sliding-window rate limiter to stay compliant.
// ──────────────────────────────────────────────

class RateLimiter {
  private timestamps: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async waitIfNeeded(): Promise<void> {
    const now = Date.now();
    // Prune old timestamps
    this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);

    if (this.timestamps.length >= this.maxRequests) {
      const oldest = this.timestamps[0];
      const waitMs = this.windowMs - (now - oldest) + 50; // 50ms buffer
      console.warn(`TED rate-limiter: waiting ${waitMs}ms (${this.timestamps.length} requests in window)`);
      await sleep(waitMs);
      this.timestamps = this.timestamps.filter((t) => Date.now() - t < this.windowMs);
    }

    this.timestamps.push(Date.now());
  }
}

// Conservative limits (well under TED policy)
const httpRateLimiter = new RateLimiter(500, 60_000);          // 500/min (policy: 700/min)
const downloadRateLimiter = new RateLimiter(400, 6 * 60_000); // 400/6min (policy: 600/6min)

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

export interface TEDSearchParams {
  /** Free text / expert query string */
  q?: string;
  noticeType?: string;
  publicationDateFrom?: string;
  publicationDateTo?: string;
  deadlineDateFrom?: string;
  deadlineDateTo?: string;
  country?: string;
  cpvCode?: string;
  text?: string;
  title?: string;
  buyerName?: string;
  procedureType?: string;
  valueFrom?: number;
  valueTo?: number;
  language?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: string;
}

/** Body sent to POST /v3/notices/search */
interface TEDSearchRequestBody {
  query: string;
  page: number;
  limit: number;
  scope?: string;
  fields?: string[];
}

export interface TEDSearchResult {
  totalResults: number;
  page: number;
  pageSize: number;
  totalPages: number;
  results: TEDNotice[];
}

export interface TEDNotice {
  noticeId: string;
  publicationNumber?: string;
  title: string;
  publicationDate?: string;
  deadlineDate?: string;
  noticeType?: string;
  country?: string;
  countryName?: string;
  region?: string;
  town?: string;
  cpvCodes?: { code: string; description?: string }[];
  buyerInfo?: {
    name?: string;
    officialName?: string;
    email?: string;
    phone?: string;
    url?: string;
    address?: string;
    mainActivity?: string;
  };
  procedureInfo?: {
    type?: string;
    accelerated?: boolean;
    framework?: boolean;
    electronicAuction?: boolean;
    gpa?: boolean;
  };
  value?: {
    estimatedTotal?: number;
    currency?: string;
    excludingVAT?: boolean;
  };
  contractInfo?: {
    type?: string;
    duration?: string;
  };
  languages?: string[];
  urls?: {
    notice?: string;
    xml?: string;
    pdf?: string;
    buyerProfile?: string;
  };
  /** Language-keyed download links (TED 3-letter codes → URLs) */
  pdfLinks?: Record<string, string>;
  signedPdfLinks?: Record<string, string>;
  htmlLinks?: Record<string, string>;
  documents?: { type?: string; title?: string; url?: string }[];
  [key: string]: unknown;
}

/** Result returned by the Validation API */
export interface TEDValidationResult {
  status: "VALID" | "VALIDATION_FAILED";
  errors: { field: string; message: string }[];
  warnings: { field: string; message: string }[];
}

/** Result returned by the Visualisation (render) API */
export interface TEDRenderResult {
  /** Base-64 encoded content (PDF) or raw HTML string */
  content: string;
  format: "pdf" | "html";
  /** Only set when format is pdf */
  contentType?: string;
}

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Fetch with automatic retry + exponential back-off + 429 handling.
 * Respects TED fair usage policy via rate limiter.
 */
async function fetchWithRetry(
  input: string,
  init?: RequestInit,
  retries = MAX_RETRIES,
  isDownload = false
): Promise<Response> {
  // Respect rate limits before every request
  await httpRateLimiter.waitIfNeeded();
  if (isDownload) await downloadRateLimiter.waitIfNeeded();

  for (let attempt = 0; attempt < retries; attempt++) {
    let response: Response;
    try {
      response = await fetch(input, init);
    } catch (err) {
      if (attempt === retries - 1) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        throw new Error(`Failed to connect to TED API: ${msg}`);
      }
      await sleep(RETRY_DELAY_MS * 2 ** attempt);
      continue;
    }

    // Rate-limited → wait and retry
    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("Retry-After") || 60);
      console.warn(`TED API rate-limited, waiting ${retryAfter}s`);
      await sleep(retryAfter * 1000);
      continue;
    }

    return response;
  }
  throw new Error("TED API: max retries exceeded");
}

// ──────────────────────────────────────────────
// ISO 3166-1 alpha-2 → alpha-3 mapping
// TED v3 expert search requires 3-letter codes.
// ──────────────────────────────────────────────

const ALPHA2_TO_ALPHA3: Record<string, string> = {
  AT: "AUT", BE: "BEL", BG: "BGR", HR: "HRV", CY: "CYP", CZ: "CZE",
  DK: "DNK", EE: "EST", FI: "FIN", FR: "FRA", DE: "DEU", GR: "GRC",
  HU: "HUN", IE: "IRL", IT: "ITA", LV: "LVA", LT: "LTU", LU: "LUX",
  MT: "MLT", NL: "NLD", PL: "POL", PT: "PRT", RO: "ROU", SK: "SVK",
  SI: "SVN", ES: "ESP", SE: "SWE",
  // EEA + candidate countries
  IS: "ISL", LI: "LIE", NO: "NOR", CH: "CHE", UK: "GBR", GB: "GBR",
  AL: "ALB", ME: "MNE", MK: "MKD", RS: "SRB", TR: "TUR", BA: "BIH",
  XK: "XKX", MD: "MDA", UA: "UKR", GE: "GEO",
};

/** Convert 2-letter to 3-letter ISO code; pass through if already 3 letters */
export function toAlpha3(code: string): string {
  const upper = code.toUpperCase().trim();
  if (upper.length === 3) return upper;
  return ALPHA2_TO_ALPHA3[upper] || upper;
}

/** Convert date to TED's YYYYMMDD format (strips dashes from ISO dates) */
export function toTedDate(date: string): string {
  // Already YYYYMMDD (8 digits, no dashes)?
  if (/^\d{8}$/.test(date)) return date;
  // ISO format YYYY-MM-DD → YYYYMMDD
  return date.replace(/-/g, "").slice(0, 8);
}

// ──────────────────────────────────────────────
// Client
// ──────────────────────────────────────────────

class TEDClient {
  private apiKey?: string;

  constructor() {
    this.apiKey = process.env.TED_API_KEY || undefined;
  }

  /** Headers shared across authenticated requests */
  private authHeaders(contentType = "application/xml"): Record<string, string> {
    const h: Record<string, string> = { "Content-Type": contentType };
    if (this.apiKey) h["Authorization"] = `Bearer ${this.apiKey}`;
    return h;
  }

  // ─── Search API (anonymous, POST /v3/notices/search) ────────

  /**
   * Build an expert query string from structured parameters.
   * TED v3 expert query syntax: field OPERATOR value, combined with AND/OR.
   * Docs: https://ted.europa.eu/en/help/expert-search
   *
   * Validated fields (v3 API):
   *   FT  = full-text search              FT ~ "text"
   *   TI  = title                         TI ~ "text"
   *   CY  = country (ISO 3166-1 alpha-3)  CY = "BGR"
   *   PC  = CPV code                      PC = "45000000"
   *   PR  = procedure type                PR = "open"
   *   NC  = notice type                   NC = "cn"
   *   PD  = publication date (YYYYMMDD)   PD >= 20250101
   *   DT  = deadline date (YYYYMMDD)      DT >= 20250101
   *   TV  = total value                   TV >= 100000
   *   OL  = original language (3-letter)  OL = "ENG"
   *
   * NOT supported in v3: CA (contracting authority).
   * Use FT full-text search for buyer name instead.
   */
  buildExpertQuery(params: TEDSearchParams): string {
    const parts: string[] = [];

    /**
     * Escape user-supplied strings so embedded double-quotes
     * don't break the expert query syntax.
     */
    const esc = (s: string): string => s.replace(/"/g, '\\"');

    // Free text / general query
    if (params.q) parts.push(`FT ~ "${esc(params.q)}"`);
    if (params.text) parts.push(`FT ~ "${esc(params.text)}"`);
    if (params.title) parts.push(`TI ~ "${esc(params.title)}"`);
    // CA (contracting authority) field does NOT exist in v3 — use FT instead
    if (params.buyerName) parts.push(`FT ~ "${esc(params.buyerName)}"`);

    // Country: TED v3 requires ISO 3166-1 alpha-3 codes (BGR, FRA, DEU, etc.)
    // Accept comma-separated codes and handle 2→3 letter conversion
    if (params.country) {
      const codes = params.country.split(",").map((c) => c.trim()).filter(Boolean);
      if (codes.length === 1) {
        parts.push(`CY = "${toAlpha3(codes[0])}"`);
      } else if (codes.length > 1) {
        // Multiple countries: CY = "BGR" OR CY = "FRA"
        const cyParts = codes.map((c) => `CY = "${toAlpha3(c)}"`);
        parts.push(`(${cyParts.join(" OR ")})`);
      }
    }

    if (params.cpvCode) {
      const codes = params.cpvCode.split(",").map((c) => c.trim()).filter(Boolean);
      if (codes.length === 1) {
        parts.push(`PC = "${esc(codes[0])}"`);
      } else if (codes.length > 1) {
        const pcParts = codes.map((c) => `PC = "${esc(c)}"`);
        parts.push(`(${pcParts.join(" OR ")})`);
      }
    }
    // NC (notice type) is NOT supported in TED v3 expert search — all values
    // are rejected. Notice type filtering is unavailable via this API.
    // if (params.noticeType) parts.push(`NC = "${esc(params.noticeType)}"`);
    if (params.procedureType) parts.push(`PR = "${esc(params.procedureType)}"`);

    // Dates: TED v3 requires YYYYMMDD (no dashes)
    // Date range: PD >= 20240601 AND PD <= 20241231 (bracket syntax NOT supported)
    if (params.publicationDateFrom) {
      parts.push(`PD >= ${toTedDate(params.publicationDateFrom)}`);
    }
    if (params.publicationDateTo) {
      parts.push(`PD <= ${toTedDate(params.publicationDateTo)}`);
    }
    if (params.deadlineDateFrom) {
      parts.push(`DT >= ${toTedDate(params.deadlineDateFrom)}`);
    }
    if (params.deadlineDateTo) {
      parts.push(`DT <= ${toTedDate(params.deadlineDateTo)}`);
    }

    if (params.valueFrom != null) {
      parts.push(`TV >= ${params.valueFrom}`);
    }
    if (params.valueTo != null) {
      parts.push(`TV <= ${params.valueTo}`);
    }
    if (params.language) parts.push(`OL = "${esc(params.language)}"`);

    // If nothing specified, return notices from last 30 days
    if (parts.length === 0) {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      const fallback = d.toISOString().slice(0, 10).replace(/-/g, "");
      return `PD >= ${fallback}`;
    }
    return parts.join(" AND ");
  }

  async searchNotices(params: TEDSearchParams): Promise<TEDSearchResult> {
    const page = params.page || 1;
    const pageSize = Math.min(params.pageSize || 20, 100);
    const query = this.buildExpertQuery(params);

    const body: TEDSearchRequestBody = {
      query,
      page,
      limit: pageSize,
      // fields is required by the API but doesn't add data to response
      // The search only returns publication-number + links
      fields: ["BT-21-Procedure", "organisation-country-buyer"],
    };

    console.log(`TED Search: POST /v3/notices/search — query: ${query}`);

    const response = await fetchWithRetry(`${TED_API_BASE}/notices/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "TenderPlatform/1.0",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`TED Search API error (${response.status}): ${text}`);
    }

    const json = await response.json();

    // Map TED API response to our format
    // TED search returns: { notices: [{publication-number, links}], totalNoticeCount, iterationNextToken, timedOut }
    return this.mapSearchResponse(json, page, pageSize);
  }

  /**
   * Map the raw TED search response.
   * Each notice only has publication-number and links (xml/pdf/html per language).
   * We generate a meaningful title from the publication number and provide URLs.
   */
  private mapSearchResponse(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    raw: any,
    page: number,
    pageSize: number
  ): TEDSearchResult {
    const notices = raw.notices || [];
    const total = raw.totalNoticeCount ?? notices.length;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const results: TEDNotice[] = notices.map((n: any) => {
      const pubNum: string = n["publication-number"] || "";
      const links = n.links || {};

      // Extract real title from BT-21-Procedure (keyed by 3-letter language code)
      const titleMap: Record<string, string> = n["BT-21-Procedure"] || {};
      const title =
        titleMap["eng"] || titleMap["ENG"] ||
        Object.values(titleMap)[0] as string || `TED Notice ${pubNum}`;

      // Extract English URLs (fallback to first available language)
      const htmlUrl = links.html?.ENG || links.htmlDirect?.ENG || Object.values(links.html || {})[0] as string | undefined;
      const pdfUrl = links.pdf?.ENG || Object.values(links.pdf || {})[0] as string | undefined;
      const xmlUrl = links.xml?.MUL || Object.values(links.xml || {})[0] as string | undefined;

      // Collect country from organisation-country-buyer field
      const countryCodes: string[] = n["organisation-country-buyer"] || [];

      const notice: TEDNotice = {
        noticeId: pubNum,
        publicationNumber: pubNum,
        title,
        country: countryCodes[0],
        urls: {
          notice: htmlUrl,
          xml: xmlUrl,
          pdf: pdfUrl,
        },
        pdfLinks: links.pdf || undefined,
        signedPdfLinks: links.pdfs || undefined,
        htmlLinks: links.html || undefined,
        languages: links.pdf ? Object.keys(links.pdf) : undefined,
      };

      return notice;
    });

    return {
      totalResults: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      results,
    };
  }

  // ─── Single-notice download helpers ────────
  // URL format: https://ted.europa.eu/{lang}/notice/{publication-number}/{format}
  // Formats: html, pdf, pdfs (signed PDF)
  // XML: https://ted.europa.eu/en/notice/{publication-number}/xml

  /** Get notice as XML string */
  async getNoticeXml(publicationNumber: string, lang = "en"): Promise<string> {
    const url = `${TED_SITE_BASE}/${lang}/notice/${publicationNumber}/xml`;
    const res = await fetchWithRetry(url, {
      headers: { "User-Agent": "TenderPlatform/1.0" },
    }, MAX_RETRIES, true);
    if (!res.ok) {
      let detail = `${res.status}`;
      try { const errBody = await res.json(); if (errBody.message) detail = errBody.message; } catch { /* ignore */ }
      throw new Error(`Failed to fetch XML for ${publicationNumber}: ${detail}`);
    }
    return res.text();
  }

  /** Get notice as PDF (returns raw bytes) */
  async getNoticePdf(publicationNumber: string, lang = "en", signed = false): Promise<ArrayBuffer> {
    const fmt = signed ? "pdfs" : "pdf";
    const url = `${TED_SITE_BASE}/${lang}/notice/${publicationNumber}/${fmt}`;
    const res = await fetchWithRetry(url, {
      headers: { "User-Agent": "TenderPlatform/1.0" },
    }, MAX_RETRIES, true);

    if (!res.ok) {
      // For signed PDFs, auto-fallback to the notice's original language
      if (signed && res.status === 404) {
        const originalLang = await this.findSignedPdfLanguage(publicationNumber);
        if (originalLang && originalLang !== lang) {
          console.log(`Signed PDF: language "${lang}" unavailable for ${publicationNumber}, retrying with "${originalLang}"`);
          return this.getNoticePdf(publicationNumber, originalLang, true);
        }
        throw new Error(
          `Signed PDF not available for ${publicationNumber}. ` +
          `This notice may not have a signed PDF.`
        );
      }

      let detail = `${res.status}`;
      try {
        const errBody = await res.json();
        if (errBody.message) detail = errBody.message;
      } catch { /* ignore parse errors */ }
      throw new Error(`Failed to fetch ${signed ? "signed " : ""}PDF for ${publicationNumber}: ${detail}`);
    }
    return res.arrayBuffer();
  }

  /**
   * Look up the original language of a notice's signed PDF
   * by querying the TED search API for its links.pdfs map.
   * Returns the 2-letter ISO code (e.g. "es") or undefined.
   */
  private async findSignedPdfLanguage(publicationNumber: string): Promise<string | undefined> {
    try {
      const searchRes = await fetchWithRetry(`${TED_API_BASE}/notices/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "TenderPlatform/1.0",
        },
        body: JSON.stringify({
          query: `ND = "${publicationNumber}"`,
          page: 1,
          limit: 1,
          fields: ["links"],
        }),
      });
      if (!searchRes.ok) return undefined;

      const json = await searchRes.json();
      const notice = json.notices?.[0];
      const pdfsLinks: Record<string, string> = notice?.links?.pdfs || {};
      const tedLangCode = Object.keys(pdfsLinks)[0]; // e.g. "SPA"
      if (!tedLangCode) return undefined;

      // Convert 3-letter TED code → 2-letter ISO (SPA → es)
      return TED_LANG_TO_ISO2[tedLangCode] || tedLangCode.toLowerCase().slice(0, 2);
    } catch {
      return undefined;
    }
  }

  /** Get notice as HTML string */
  async getNoticeHtml(publicationNumber: string, lang = "en"): Promise<string> {
    const url = `${TED_SITE_BASE}/${lang}/notice/${publicationNumber}/html`;
    const res = await fetchWithRetry(url, {
      headers: { "User-Agent": "TenderPlatform/1.0" },
    }, MAX_RETRIES, true);
    if (!res.ok) {
      let detail = `${res.status}`;
      try { const errBody = await res.json(); if (errBody.message) detail = errBody.message; } catch { /* ignore */ }
      throw new Error(`Failed to fetch HTML for ${publicationNumber}: ${detail}`);
    }
    return res.text();
  }

  // ─── Direct link builders (no fetch, just URL generation) ──

  /** Build direct link URL per TED documentation */
  static noticeUrl(publicationNumber: string, format: "html" | "pdf" | "pdfs" | "xml", lang = "en"): string {
    return `${TED_SITE_BASE}/${lang}/notice/${publicationNumber}/${format}`;
  }

  /** Build bulk download URL for a daily package (OJ S number) */
  static dailyPackageUrl(ojsNumber: string): string {
    return `${TED_SITE_BASE}/packages/daily/${ojsNumber}`;
  }

  /** Build bulk download URL for a monthly package */
  static monthlyPackageUrl(year: number, month: number): string {
    return `${TED_SITE_BASE}/packages/monthly/${year}-${month}`;
  }

  /** Build release calendar download URL */
  static releaseCalendarUrl(year: number, format: "XLS" | "PDF" | "CSV", lang = "en"): string {
    return `${TED_SITE_BASE}/${lang}/release-calendar/-/download/file/${format}/${year}`;
  }

  // ─── Validation API (requires API key) ─────

  /**
   * Validate a notice XML against TED schemas.
   * POST /v3/notices/validate
   *
   * Requires TED_API_KEY in environment.
   */
  async validateNotice(noticeXml: string, language = "en"): Promise<TEDValidationResult> {
    if (!this.apiKey) {
      throw new Error(
        "TED API key required for validation. Set TED_API_KEY in .env.local"
      );
    }

    // Clean the XML: strip BOM, leading whitespace, normalize line endings
    const cleanXml = sanitizeXml(noticeXml);

    // TED v3 API expects JSON with base64-encoded XML
    const body = JSON.stringify({
      notice: Buffer.from(cleanXml).toString("base64"),
      language,
      validationMode: "static",
    });

    const res = await fetchWithRetry(`${TED_API_BASE}/notices/validate`, {
      method: "POST",
      headers: this.authHeaders("application/json"),
      body,
    });

    const responseText = await res.text();

    if (!res.ok) {
      throw new Error(`TED Validation API error (${res.status}): ${responseText}`);
    }

    // TED v3 validation returns XML (SVRL schematron output), not JSON
    // Parse it to extract validation status
    const isValid = !responseText.includes("svrl:failed-assert");
    
    const errors: { field: string; message: string }[] = [];
    const warnings: { field: string; message: string }[] = [];
    
    // Extract failed-assert messages (errors) - simpler regex without 's' flag
    const failedAssertMatches = responseText.match(/<svrl:failed-assert[^>]*>[\s\S]*?<\/svrl:failed-assert>/g);
    if (failedAssertMatches) {
      for (const assertBlock of failedAssertMatches) {
        const textMatch = assertBlock.match(/<svrl:text>([\s\S]*?)<\/svrl:text>/);
        const locationMatch = assertBlock.match(/location="([^"]*)"/);
        if (textMatch) {
          errors.push({
            field: locationMatch ? locationMatch[1] : "unknown",
            message: textMatch[1].trim().replace(/<[^>]+>/g, ''), // Strip any nested tags
          });
        }
      }
    }
    
    // Extract successful-report messages (warnings)
    const reportMatches = responseText.match(/<svrl:successful-report[^>]*>[\s\S]*?<\/svrl:successful-report>/g);
    if (reportMatches) {
      for (const reportBlock of reportMatches) {
        const textMatch = reportBlock.match(/<svrl:text>([\s\S]*?)<\/svrl:text>/);
        const locationMatch = reportBlock.match(/location="([^"]*)"/);
        if (textMatch) {
          warnings.push({
            field: locationMatch ? locationMatch[1] : "unknown",
            message: textMatch[1].trim().replace(/<[^>]+>/g, ''),
          });
        }
      }
    }

    return {
      status: isValid ? "VALID" : "VALIDATION_FAILED",
      errors,
      warnings,
    };
  }

  // ─── Visualisation API (requires API key) ──

  /**
   * Render a notice XML into PDF or HTML for user-friendly display.
   * POST /v3/notices/render
   *
   * Requires TED_API_KEY in environment.
   */
  async renderNotice(
    noticeXml: string,
    format: "pdf" | "html" = "html",
    language = "en"
  ): Promise<TEDRenderResult> {
    if (!this.apiKey) {
      throw new Error(
        "TED API key required for rendering. Set TED_API_KEY in .env.local"
      );
    }

    // Clean the XML: strip BOM, leading whitespace, normalize line endings
    const cleanXml = sanitizeXml(noticeXml);

    // TED v3 API expects JSON with base64-encoded XML
    const body = JSON.stringify({
      file: Buffer.from(cleanXml).toString("base64"),
      format: format.toUpperCase(), // API expects "PDF" or "HTML"
      language,
    });

    const res = await fetchWithRetry(`${TED_API_BASE}/notices/render`, {
      method: "POST",
      headers: this.authHeaders("application/json"),
      body,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`TED Visualisation API error (${res.status}): ${text}`);
    }

    // Check content type to handle both JSON and direct responses
    const contentType = res.headers.get("content-type") || "";
    
    if (format === "pdf") {
      const buf = await res.arrayBuffer();
      const base64 = Buffer.from(buf).toString("base64");
      return { content: base64, format: "pdf", contentType: "application/pdf" };
    }

    // For HTML, handle both JSON-wrapped and direct HTML responses
    if (contentType.includes("application/json")) {
      const json = await res.json();
      return { content: json.content || json, format: "html" };
    }
    
    const html = await res.text();
    return { content: html, format: "html" };
  }

  /**
   * Convenience: fetch a notice's XML by publication number, then render it.
   */
  async renderNoticeByNumber(
    publicationNumber: string,
    format: "pdf" | "html" = "html",
    language = "en"
  ): Promise<TEDRenderResult> {
    const xml = await this.getNoticeXml(publicationNumber);
    return this.renderNotice(xml, format, language);
  }

  /**
   * Convenience: fetch a notice's XML by publication number, then validate it.
   */
  async validateNoticeByNumber(
    publicationNumber: string,
    language = "en"
  ): Promise<TEDValidationResult> {
    const xml = await this.getNoticeXml(publicationNumber);
    return this.validateNotice(xml, language);
  }

  /** Whether the API key is configured (needed for validation + visualisation) */
  get hasApiKey(): boolean {
    return !!this.apiKey;
  }
}

export const tedClient = new TEDClient();
