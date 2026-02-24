/**
 * TED Client Integration — End-to-end tests via the app's API routes
 *
 * These tests call our Next.js API endpoint (/api/search) which
 * internally uses the TEDClient class. They validate the full flow:
 *   Client params → Expert query → TED API → Response mapping → Unified format
 *
 * Requires the dev server to be running on localhost:3000.
 * If the server is not running, these tests will be skipped.
 */
import { describe, it, expect, beforeAll, beforeEach } from "vitest";

const BASE_URL = "http://localhost:3000";
let serverAvailable = false;

function delay(ms = 1500) {
  return new Promise((r) => setTimeout(r, ms));
}

beforeAll(async () => {
  try {
    const res = await fetch(`${BASE_URL}/api/config`, { signal: AbortSignal.timeout(3000) });
    serverAvailable = res.ok;
  } catch {
    serverAvailable = false;
  }
});

function skipIfNoServer() {
  if (!serverAvailable) {
    console.log("⏭  Skipping: dev server not running on localhost:3000");
    return true;
  }
  return false;
}

describe("App API — /api/search (TED source)", () => {
  // Stagger requests to respect TED fair usage
  beforeEach(() => delay());

  it("should return TED results through unified search", async () => {
    if (skipIfNoServer()) return;

    const res = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        query: "construction",
        page: 1,
        pageSize: 5,
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data).toHaveProperty("results");
    expect(data).toHaveProperty("totalResults");
    expect(data).toHaveProperty("sources");
    expect(data.sources).toHaveProperty("ted");
    expect(data.sources.ted.count).toBeGreaterThan(0);
    expect(data.results.length).toBeLessThanOrEqual(5);
  });

  it("should map TED notices to unified format correctly", async () => {
    if (skipIfNoServer()) return;

    const res = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        query: "services",
        page: 1,
        pageSize: 1,
      }),
    });

    const data = await res.json();
    expect(data.results.length).toBeGreaterThan(0);

    const result = data.results[0];
    // Unified format must have these fields
    expect(result).toHaveProperty("id");
    expect(result).toHaveProperty("source", "TED");
    expect(result).toHaveProperty("sourceId");
    expect(result).toHaveProperty("title");
    expect(result.id).toMatch(/^ted_/);
    expect(result.sourceId).toBeTruthy();
  });

  it("should return notice URLs in unified results", async () => {
    if (skipIfNoServer()) return;

    const res = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        query: "IT services",
        page: 1,
        pageSize: 1,
      }),
    });

    const data = await res.json();
    const result = data.results[0];

    // Should have a notice URL
    expect(result.noticeUrl).toBeTruthy();
    expect(result.noticeUrl).toContain("ted.europa.eu");
  });

  it("should handle country filter in unified search", async () => {
    if (skipIfNoServer()) return;

    // Our unified-search passes 2-letter codes, but ted-client now
    // converts them to 3-letter before sending to TED API
    const res = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        countries: ["BG"],
        page: 1,
        pageSize: 3,
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.sources.ted).toBeDefined();
    // Country filter should NOT cause an error (we convert BG → BGR)
    expect(data.sources.ted.error).toBeUndefined();
    expect(data.sources.ted.count).toBeGreaterThan(0);
  });

  it("should handle CPV code filter in unified search", async () => {
    if (skipIfNoServer()) return;

    const res = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        cpvCodes: ["72000000"],
        page: 1,
        pageSize: 3,
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.sources.ted.error).toBeUndefined();
    expect(data.sources.ted.count).toBeGreaterThan(0);
  });

  it("should paginate results correctly", { timeout: 60_000 }, async () => {
    if (skipIfNoServer()) return;

    const res1 = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        query: "construction",
        page: 1,
        pageSize: 2,
      }),
    });

    await delay(2000);

    const res2 = await fetch(`${BASE_URL}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sources: ["TED"],
        query: "construction",
        page: 2,
        pageSize: 2,
      }),
    });

    const data1 = await res1.json();
    const data2 = await res2.json();

    expect(data1.page).toBe(1);
    expect(data2.page).toBe(2);
    // Pages should have different results
    if (data1.results.length > 0 && data2.results.length > 0) {
      expect(data1.results[0].sourceId).not.toBe(data2.results[0].sourceId);
    }
  });
});

describe("App API — /api/config (TED status)", () => {
  it("should report TED API key status", async () => {
    if (skipIfNoServer()) return;

    const res = await fetch(`${BASE_URL}/api/config`);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data).toHaveProperty("hasTedApiKey");
    expect(typeof data.hasTedApiKey).toBe("boolean");
  });
});
