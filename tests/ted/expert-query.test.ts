/**
 * TED Expert Query Builder — Unit tests + Live validation
 *
 * These tests validate that the expert query builder in ted-client.ts
 * produces syntactically correct queries per the TED v3 expert search spec.
 *
 * TED v3 Expert Query Syntax (validated fields):
 *   FT  ~ "text"            Full-text search (contains)
 *   CY  = "BGR"             Country — 3-letter ISO 3166-1 alpha-3
 *   PC  = "45000000"        CPV code
 *   NC  = "cn"              Notice type (cn = contract notice)
 *   PR  = "open"            Procedure type
 *   PD  >= 20250101         Publication date — YYYYMMDD (no dashes!)
 *   DT  >= 20250301         Deadline date — YYYYMMDD
 *   TV  >= 100000           Total value
 *   OL  = "ENG"             Original language — 3-letter code
 *   TI  ~ "hospital"        Title contains
 *
 * NOT supported in v3: CA (contracting authority), PD = [x TO y] bracket syntax.
 * Date ranges use: PD >= 20250101 AND PD <= 20251231
 *
 * Combined with AND / OR operators.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { toAlpha3, toTedDate, tedClient } from "../../src/lib/ted-client";

const TED_API = "https://api.ted.europa.eu/v3/notices/search";
const FIELDS = ["BT-21-Procedure", "organisation-country-buyer"];

/** Small delay between live API tests to avoid rate limits */
function delay(ms = 1500) {
  return new Promise((r) => setTimeout(r, ms));
}

async function queryReturnsResults(query: string, retries = 3): Promise<{
  ok: boolean;
  total: number;
  error?: string;
}> {
  for (let attempt = 0; attempt < retries; attempt++) {
    const res = await fetch(TED_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "TenderPlatform-Tests/1.0",
      },
      body: JSON.stringify({ query, page: 1, limit: 1, fields: FIELDS }),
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
      return { ok: false, total: 0, error: `Non-JSON response: ${text.slice(0, 100)}` };
    }

    if (!res.ok) {
      return { ok: false, total: 0, error: data.message || `HTTP ${res.status}` };
    }

    return { ok: true, total: data.totalNoticeCount ?? 0 };
  }
  return { ok: false, total: 0, error: "Max retries exceeded" };
}

describe("TED Expert Query Syntax — Live validation", () => {
  beforeEach(() => delay());

  it("FT ~ (full-text search) should be valid syntax", async () => {
    const result = await queryReturnsResults('FT ~ "construction"');
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("CY = (country filter, 3-letter ISO) should be valid syntax", async () => {
    // TED v3 requires alpha-3: BGR, not BG
    const result = await queryReturnsResults('CY = "BGR"');
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("PC = (CPV code filter) should be valid syntax", async () => {
    // 72000000 = IT services
    const result = await queryReturnsResults('PC = "72000000"');
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("PD >= (date from, YYYYMMDD) should be valid syntax", async () => {
    // Dates MUST be YYYYMMDD — no dashes
    const result = await queryReturnsResults("PD >= 20240101");
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("PD date range (AND, not brackets) should be valid syntax", async () => {
    // Bracket syntax PD = [x TO y] is NOT supported in v3
    // Must use: PD >= X AND PD <= Y
    const result = await queryReturnsResults(
      "PD >= 20240601 AND PD <= 20241231"
    );
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("TI ~ (title contains) should be valid syntax", async () => {
    const result = await queryReturnsResults('TI ~ "hospital"');
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("OL = (language filter, 3-letter) should be valid syntax", async () => {
    // TED v3 requires 3-letter language codes: ENG, not EN
    const result = await queryReturnsResults('OL = "ENG"');
    expect(result.ok).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it("should support AND combination of multiple filters", async () => {
    const result = await queryReturnsResults(
      'CY = "FRA" AND PC = "45000000" AND PD >= 20240101'
    );
    expect(result.ok).toBe(true);
    // Narrow filter: might return 0, but should not be a syntax error
    expect(result.error).toBeUndefined();
  });

  it("should support combining FT with CY and PD", async () => {
    const result = await queryReturnsResults(
      'FT ~ "IT services" AND CY = "DEU" AND PD >= 20240101'
    );
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("should reject obviously invalid syntax", async () => {
    const result = await queryReturnsResults("THIS IS NOT VALID @@@ !!!");
    expect(result.ok).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("should reject 2-letter country codes (CY = BG)", async () => {
    // This is a KEY validation — TED v3 does NOT accept 2-letter codes
    const result = await queryReturnsResults('CY = "BG"');
    expect(result.ok).toBe(false);
    expect(result.error).toContain("not supported");
  });
});

// ── Helper function tests ────────────────────────────────────

describe("toAlpha3 — ISO country code converter", () => {
  it("should convert 2-letter to 3-letter codes", () => {
    expect(toAlpha3("BG")).toBe("BGR");
    expect(toAlpha3("FR")).toBe("FRA");
    expect(toAlpha3("DE")).toBe("DEU");
    expect(toAlpha3("IT")).toBe("ITA");
    expect(toAlpha3("GB")).toBe("GBR");
    expect(toAlpha3("UK")).toBe("GBR");
  });

  it("should pass through 3-letter codes unchanged", () => {
    expect(toAlpha3("BGR")).toBe("BGR");
    expect(toAlpha3("FRA")).toBe("FRA");
    expect(toAlpha3("DEU")).toBe("DEU");
  });

  it("should be case-insensitive", () => {
    expect(toAlpha3("bg")).toBe("BGR");
    expect(toAlpha3("Bg")).toBe("BGR");
  });
});

describe("toTedDate — date format converter", () => {
  it("should strip dashes from ISO dates", () => {
    expect(toTedDate("2025-01-15")).toBe("20250115");
    expect(toTedDate("2024-06-01")).toBe("20240601");
  });

  it("should pass through YYYYMMDD format unchanged", () => {
    expect(toTedDate("20250115")).toBe("20250115");
  });

  it("should handle date-time strings by taking first 8 chars", () => {
    expect(toTedDate("2025-01-15T10:30:00")).toBe("20250115");
  });
});

// ── Query builder output validation (string level) ──────────

describe("Expert Query Builder — Output format", () => {
  /**
   * Test the actual buildExpertQuery method from ted-client.ts
   * via the exported tedClient instance. This ensures we test
   * the real implementation, not a duplicated copy.
   */
  function buildQuery(params: {
    q?: string;
    text?: string;
    title?: string;
    country?: string;
    cpvCode?: string;
    noticeType?: string;
    procedureType?: string;
    publicationDateFrom?: string;
    publicationDateTo?: string;
    deadlineDateFrom?: string;
    deadlineDateTo?: string;
    valueFrom?: number;
    valueTo?: number;
    language?: string;
    buyerName?: string;
  }): string {
    // Use the real exported method from tedClient
    return tedClient.buildExpertQuery(params);
  }

  it("should produce FT query for free text", () => {
    const q = buildQuery({ q: "IT services" });
    expect(q).toBe('FT ~ "IT services"');
  });

  it("should produce country query with 3-letter ISO code", () => {
    const q = buildQuery({ country: "BG" });
    expect(q).toBe('CY = "BGR"');
  });

  it("should produce CPV query", () => {
    const q = buildQuery({ cpvCode: "45000000" });
    expect(q).toBe('PC = "45000000"');
  });

  it("should produce multi-CPV query with OR", () => {
    const q = buildQuery({ cpvCode: "45000000,72000000" });
    expect(q).toBe('(PC = "45000000" OR PC = "72000000")');
  });

  it("should produce date range query with AND (no brackets)", () => {
    const q = buildQuery({
      publicationDateFrom: "2025-01-01",
      publicationDateTo: "2025-12-31",
    });
    expect(q).toBe("PD >= 20250101 AND PD <= 20251231");
  });

  it("should produce date-from-only query in YYYYMMDD", () => {
    const q = buildQuery({ publicationDateFrom: "2025-06-01" });
    expect(q).toBe("PD >= 20250601");
  });

  it("should produce combined query with AND", () => {
    const q = buildQuery({
      q: "construction",
      country: "FR",
      cpvCode: "45000000",
      publicationDateFrom: "2025-01-01",
    });
    expect(q).toBe(
      'FT ~ "construction" AND CY = "FRA" AND PC = "45000000" AND PD >= 20250101'
    );
  });

  it("should produce value range query", () => {
    const q = buildQuery({ valueFrom: 100000, valueTo: 1000000 });
    expect(q).toBe("TV >= 100000 AND TV <= 1000000");
  });

  it("should produce title and buyer queries (buyer uses FT not CA)", () => {
    const q = buildQuery({ title: "hospital", buyerName: "Ministry" });
    expect(q).toBe('TI ~ "hospital" AND FT ~ "Ministry"');
  });

  it("should default to recent date in YYYYMMDD when no params", () => {
    const q = buildQuery({});
    // Dynamic fallback: PD >= {30 days ago in YYYYMMDD}
    expect(q).toMatch(/^PD >= \d{8}$/);
  });

  it("should handle multi-country with OR", () => {
    const q = buildQuery({ country: "BG,FR" });
    expect(q).toBe('(CY = "BGR" OR CY = "FRA")');
  });

  it("should escape double quotes in user input to prevent injection", () => {
    const q = buildQuery({ q: 'test "injection" attempt' });
    expect(q).toBe('FT ~ "test \\"injection\\" attempt"');
    // The outer quotes should still be balanced
    const quoteCount = (q.match(/(?<!\\)"/g) || []).length;
    expect(quoteCount % 2).toBe(0);
  });
});
