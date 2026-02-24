/**
 * TED Search API — Live integration tests
 *
 * These tests hit the real TED API (https://api.ted.europa.eu/v3/notices/search).
 * The Search API is anonymous and does not require an API key.
 *
 * They verify:
 *   1. Correct POST endpoint & request body shape
 *   2. Response structure (notices[], totalNoticeCount, links)
 *   3. Expert query syntax for various filter combinations
 *   4. Pagination via page + limit
 *   5. Fair-usage-compliant rate limiting
 *
 * TED v3 expert query field reference:
 *   CY  = 3-letter ISO country code (BGR, FRA, DEU)
 *   PD  = publication date in YYYYMMDD format
 *   OL  = 3-letter language code (ENG, FRA)
 *   PC  = CPV code (quotes required)
 *   FT  ~ "text" (full-text search)
 *
 * Reference: https://ted.europa.eu/en/simap/api
 */
import { describe, it, expect, beforeEach } from "vitest";

const TED_API = "https://api.ted.europa.eu/v3/notices/search";
const REQUIRED_FIELDS = ["BT-21-Procedure", "organisation-country-buyer"];

// ── Helpers ──────────────────────────────────────────────────

interface SearchBody {
  query: string;
  page: number;
  limit: number;
  fields: string[];
}

/** Small delay between tests to avoid hitting rate limits */
function delay(ms = 1500) {
  return new Promise((r) => setTimeout(r, ms));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function tedSearch(body: SearchBody, retries = 3): Promise<{ status: number; data: any }> {
  for (let attempt = 0; attempt < retries; attempt++) {
    const res = await fetch(TED_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "TenderPlatform-Tests/1.0",
      },
      body: JSON.stringify(body),
    });

    // Retry on rate limit
    if (res.status === 429 && attempt < retries - 1) {
      const wait = Math.min(30_000, (attempt + 1) * 10_000);
      console.log(`  ⏳ TED rate-limited (429), waiting ${wait / 1000}s before retry ${attempt + 2}/${retries}`);
      await delay(wait);
      continue;
    }

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { _raw: text };
    }
    return { status: res.status, data };
  }
  throw new Error("TED API: max retries exceeded");
}

// ── Tests ────────────────────────────────────────────────────

describe("TED Search API — POST /v3/notices/search", () => {
  // Stagger requests to stay within fair usage policy
  beforeEach(() => delay());

  it("should return results for a basic full-text query", async () => {
    const { status, data } = await tedSearch({
      query: 'FT ~ "construction"',
      page: 1,
      limit: 5,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(200);
    expect(data).toHaveProperty("notices");
    expect(data).toHaveProperty("totalNoticeCount");
    expect(data.totalNoticeCount).toBeGreaterThan(0);
    expect(Array.isArray(data.notices)).toBe(true);
    expect(data.notices.length).toBeLessThanOrEqual(5);
  });

  it("should return correct notice structure with publication-number and links", async () => {
    const { data } = await tedSearch({
      query: 'FT ~ "IT services"',
      page: 1,
      limit: 1,
      fields: REQUIRED_FIELDS,
    });

    expect(data.notices.length).toBeGreaterThan(0);

    const notice = data.notices[0];
    expect(notice).toHaveProperty("publication-number");
    expect(typeof notice["publication-number"]).toBe("string");
    expect(notice["publication-number"]).toMatch(/^\d+-\d{4}$/); // e.g. 123456-2024

    expect(notice).toHaveProperty("links");
    expect(notice.links).toHaveProperty("xml");
    expect(notice.links).toHaveProperty("pdf");
    expect(notice.links).toHaveProperty("html");
  });

  it("should return valid download URLs in links", async () => {
    const { data } = await tedSearch({
      query: 'FT ~ "medical"',
      page: 1,
      limit: 1,
      fields: REQUIRED_FIELDS,
    });

    const notice = data.notices[0];
    const pubNum = notice["publication-number"];

    // XML links should follow: https://ted.europa.eu/{lang}/notice/{pubNum}/xml
    const xmlUrl = notice.links.xml?.MUL || Object.values(notice.links.xml || {})[0] as string;
    expect(xmlUrl).toContain(`/notice/${pubNum}/xml`);
    expect(xmlUrl).toMatch(/^https:\/\/ted\.europa\.eu\//);

    // PDF links should follow: https://ted.europa.eu/{lang}/notice/{pubNum}/pdf
    const pdfUrl = Object.values(notice.links.pdf || {})[0] as string;
    expect(pdfUrl).toContain(`/notice/${pubNum}/pdf`);

    // HTML links should contain the publication number
    const htmlUrl = Object.values(notice.links.html || {})[0] as string;
    expect(htmlUrl).toContain(pubNum);
  });

  it("should filter by country using CY field (3-letter ISO)", async () => {
    // TED v3 requires 3-letter ISO 3166-1 alpha-3 codes
    const { status, data } = await tedSearch({
      query: 'CY = "FRA"',
      page: 1,
      limit: 3,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(200);
    expect(data.totalNoticeCount).toBeGreaterThan(0);
    expect(data.notices.length).toBeLessThanOrEqual(3);
  });

  it("should filter by CPV code using PC field", async () => {
    // 45000000 = Construction work
    const { status, data } = await tedSearch({
      query: 'PC = "45000000"',
      page: 1,
      limit: 3,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(200);
    expect(data.totalNoticeCount).toBeGreaterThan(0);
  });

  it("should support date range filtering with PD field (YYYYMMDD)", async () => {
    // TED v3 requires YYYYMMDD format (no dashes) and AND between bounds
    const { status, data } = await tedSearch({
      query: "PD >= 20250101 AND PD <= 20251231",
      page: 1,
      limit: 3,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(200);
    expect(data.totalNoticeCount).toBeGreaterThan(0);
  });

  it("should support combined filters (country + CPV + text)", async () => {
    const { status, data } = await tedSearch({
      query: 'CY = "DEU" AND PC = "72000000" AND FT ~ "software"',
      page: 1,
      limit: 5,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(200);
    // Narrow filter — might return 0 results but should not error
    expect(data).toHaveProperty("totalNoticeCount");
    expect(typeof data.totalNoticeCount).toBe("number");
  });

  it("should paginate correctly with page parameter", async () => {
    const page1 = await tedSearch({
      query: 'FT ~ "services"',
      page: 1,
      limit: 2,
      fields: REQUIRED_FIELDS,
    });

    await delay(600);

    const page2 = await tedSearch({
      query: 'FT ~ "services"',
      page: 2,
      limit: 2,
      fields: REQUIRED_FIELDS,
    });

    expect(page1.status).toBe(200);
    expect(page2.status).toBe(200);

    // Both should have results
    expect(page1.data.notices.length).toBe(2);
    expect(page2.data.notices.length).toBe(2);

    // Publication numbers should differ between pages
    const pub1 = page1.data.notices.map((n: Record<string, unknown>) => n["publication-number"]);
    const pub2 = page2.data.notices.map((n: Record<string, unknown>) => n["publication-number"]);
    const overlap = pub1.filter((p: string) => pub2.includes(p));
    expect(overlap.length).toBe(0);
  });

  it("should return 400 for invalid expert query syntax", async () => {
    const { status, data } = await tedSearch({
      query: "INVALID QUERY !!!",
      page: 1,
      limit: 1,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(400);
    expect(data).toHaveProperty("message");
  });

  it("should return 400 when fields is empty", async () => {
    const { status, data } = await tedSearch({
      query: 'FT ~ "test"',
      page: 1,
      limit: 1,
      fields: [],
    });

    expect(status).toBe(400);
    expect(data).toHaveProperty("message");
  });

  it("should handle zero-result queries gracefully", async () => {
    const { status, data } = await tedSearch({
      query: 'FT ~ "xyznonexistent99999zzz"',
      page: 1,
      limit: 5,
      fields: REQUIRED_FIELDS,
    });

    expect(status).toBe(200);
    expect(data.totalNoticeCount).toBe(0);
    expect(data.notices).toEqual([]);
  });
});
