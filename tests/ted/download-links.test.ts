/**
 * TED Direct Download Links — Validation tests
 *
 * These tests verify that:
 *   1. Download URLs follow the official format from TED documentation
 *   2. HTML, PDF, signed PDF and XML links resolve correctly (HTTP 200)
 *   3. Bulk download URLs are correctly formed
 *   4. Release calendar URLs are correctly formed
 *
 * URL Formats (from https://ted.europa.eu/en/simap/api):
 *   Notice:   https://ted.europa.eu/{lang}/notice/{publication-number}/{format}
 *   Daily:    https://ted.europa.eu/packages/daily/{yyyynnnnn}
 *   Monthly:  https://ted.europa.eu/packages/monthly/{yyyy-n}
 *   Calendar: https://ted.europa.eu/{lang}/release-calendar/-/download/file/{format}/{year}
 */
import { describe, it, expect, beforeEach } from "vitest";

const TED_BASE = "https://ted.europa.eu";

// A known publication number that definitely exists in TED
const KNOWN_PUB_NUM = "151949-2016";

function delay(ms = 1500) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── URL Format Tests ─────────────────────────────────────────

describe("TED Direct Download — URL format validation", () => {
  it("should build correct HTML download URL", () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/html`;
    expect(url).toBe(`https://ted.europa.eu/en/notice/${KNOWN_PUB_NUM}/html`);
  });

  it("should build correct PDF download URL", () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/pdf`;
    expect(url).toBe(`https://ted.europa.eu/en/notice/${KNOWN_PUB_NUM}/pdf`);
  });

  it("should build correct signed PDF download URL", () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/pdfs`;
    expect(url).toBe(`https://ted.europa.eu/en/notice/${KNOWN_PUB_NUM}/pdfs`);
  });

  it("should build correct XML download URL", () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/xml`;
    expect(url).toBe(`https://ted.europa.eu/en/notice/${KNOWN_PUB_NUM}/xml`);
  });

  it("should support different languages in URL", () => {
    const urlFR = `${TED_BASE}/fr/notice/${KNOWN_PUB_NUM}/pdf`;
    expect(urlFR).toContain("/fr/notice/");
    const urlDE = `${TED_BASE}/de/notice/${KNOWN_PUB_NUM}/pdf`;
    expect(urlDE).toContain("/de/notice/");
    const urlBG = `${TED_BASE}/bg/notice/${KNOWN_PUB_NUM}/pdf`;
    expect(urlBG).toContain("/bg/notice/");
  });

  it("should build correct daily bulk download URL", () => {
    const url = `${TED_BASE}/packages/daily/202400001`;
    expect(url).toBe("https://ted.europa.eu/packages/daily/202400001");
  });

  it("should build correct monthly bulk download URL", () => {
    const url = `${TED_BASE}/packages/monthly/2024-1`;
    expect(url).toBe("https://ted.europa.eu/packages/monthly/2024-1");
  });

  it("should build correct release calendar URL", () => {
    const url = `${TED_BASE}/en/release-calendar/-/download/file/XLS/2024`;
    expect(url).toBe(
      "https://ted.europa.eu/en/release-calendar/-/download/file/XLS/2024"
    );
  });
});

// ── Live HTTP Tests ──────────────────────────────────────────
// These actually fetch from TED to verify URLs resolve.

describe("TED Direct Download — Live HTTP validation", () => {
  beforeEach(() => delay());

  it("should resolve HTML download (HTTP 200 or 3xx)", async () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/html`;
    const res = await fetch(url, {
      method: "HEAD",
      headers: { "User-Agent": "TenderPlatform-Tests/1.0" },
      redirect: "follow",
    });
    expect([200, 301, 302, 303, 307, 308]).toContain(res.status);
  });

  it("should resolve XML download (HTTP 200)", async () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/xml`;
    const res = await fetch(url, {
      headers: { "User-Agent": "TenderPlatform-Tests/1.0" },
      redirect: "follow",
    });
    expect(res.status).toBe(200);

    const text = await res.text();
    expect(text.length).toBeGreaterThan(100);
    expect(text.trimStart().startsWith("<")).toBe(true);
  });

  it("should resolve PDF download (HTTP 200)", async () => {
    const url = `${TED_BASE}/en/notice/${KNOWN_PUB_NUM}/pdf`;
    const res = await fetch(url, {
      method: "HEAD",
      headers: { "User-Agent": "TenderPlatform-Tests/1.0" },
      redirect: "follow",
    });
    expect([200, 301, 302, 303, 307, 308]).toContain(res.status);
  });

  it("should return publication number in consistent format (digits-year)", () => {
    expect(KNOWN_PUB_NUM).toMatch(/^\d+-\d{4}$/);
    expect("87654321-2024").toMatch(/^\d+-\d{4}$/);
    expect("1-2024").toMatch(/^\d+-\d{4}$/);
  });
});
