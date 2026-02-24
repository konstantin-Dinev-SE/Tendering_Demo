/**
 * Unit tests for the API middleware (auth + rate limiting).
 *
 * These tests mock NextRequest/NextResponse to verify middleware behavior
 * without requiring a running server.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// We need to test the middleware function directly.
// Since Next.js middleware runs in edge runtime, we mock the minimal API.

// Mock NextResponse before importing middleware
vi.mock("next/server", () => {
  class MockNextResponse {
    body: unknown;
    status: number;
    _headers: Map<string, string>;

    constructor(body?: unknown, init?: { status?: number; headers?: Record<string, string> }) {
      this.body = body;
      this.status = init?.status || 200;
      this._headers = new Map(Object.entries(init?.headers || {}));
    }

    static json(body: unknown, init?: { status?: number; headers?: Record<string, string> }) {
      return new MockNextResponse(body, init);
    }

    static next() {
      const res = new MockNextResponse(null, { status: 200 });
      res._headers = new Map();
      return res;
    }

    get headers() {
      return {
        set: (key: string, value: string) => this._headers.set(key, value),
        get: (key: string) => this._headers.get(key),
      };
    }
  }

  return {
    NextRequest: vi.fn(),
    NextResponse: MockNextResponse,
  };
});

function createMockRequest(pathname: string, options: {
  headers?: Record<string, string>;
} = {}) {
  return {
    nextUrl: {
      pathname,
      searchParams: new URLSearchParams(),
    },
    headers: {
      get: (key: string) => options.headers?.[key.toLowerCase()] || null,
    },
  };
}

describe("Middleware", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Reset env for each test
    delete process.env.API_AUTH_SECRET;
    delete process.env.RATE_LIMIT_RPM;
    vi.resetModules();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("allows requests to non-API routes without processing", async () => {
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/tenders");
    const res = middleware(req as any);
    expect(res.status).toBe(200);
  });

  it("allows public API routes without auth", async () => {
    process.env.API_AUTH_SECRET = "test-secret";
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/tenders", {
      headers: { "x-forwarded-for": "1.1.1.1" },
    });
    const res = middleware(req as any);
    expect(res.status).toBe(200);
  });

  it("rejects protected routes without auth when secret is set", async () => {
    process.env.API_AUTH_SECRET = "test-secret";
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/offers", {
      headers: { "x-forwarded-for": "2.2.2.2" },
    });
    const res = middleware(req as any);
    expect(res.status).toBe(401);
  });

  it("allows protected routes with correct Bearer token", async () => {
    process.env.API_AUTH_SECRET = "test-secret";
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/offers", {
      headers: {
        authorization: "Bearer test-secret",
        "x-forwarded-for": "3.3.3.3",
      },
    });
    const res = middleware(req as any);
    expect(res.status).toBe(200);
  });

  it("rejects protected routes with wrong Bearer token", async () => {
    process.env.API_AUTH_SECRET = "test-secret";
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/contracts", {
      headers: {
        authorization: "Bearer wrong-token",
        "x-forwarded-for": "4.4.4.4",
      },
    });
    const res = middleware(req as any);
    expect(res.status).toBe(401);
  });

  it("allows same-origin browser requests to protected routes", async () => {
    process.env.API_AUTH_SECRET = "test-secret";
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/offers", {
      headers: {
        origin: "http://localhost:3000",
        host: "localhost:3000",
        "x-forwarded-for": "5.5.5.5",
      },
    });
    const res = middleware(req as any);
    expect(res.status).toBe(200);
  });

  it("allows all routes when no API_AUTH_SECRET is set", async () => {
    // No secret set
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/offers", {
      headers: { "x-forwarded-for": "6.6.6.6" },
    });
    const res = middleware(req as any);
    expect(res.status).toBe(200);
  });

  it("adds rate limit headers to responses", async () => {
    const { middleware } = await import("@/middleware");
    const req = createMockRequest("/api/tenders", {
      headers: { "x-forwarded-for": "7.7.7.7" },
    });
    const res = middleware(req as any);
    expect(res.headers.get("X-RateLimit-Limit")).toBeDefined();
  });
});
