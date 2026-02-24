import { NextRequest, NextResponse } from "next/server";

// ──────────────────────────────────────────────
// API Key Authentication
// ──────────────────────────────────────────────
// Set API_AUTH_SECRET in .env.local to enable.
// Clients pass: Authorization: Bearer <API_AUTH_SECRET>
// Browser/UI requests (no auth header) are also allowed when
// the request comes from the same origin (CSRF protection via
// Origin / Referer header check).
// ──────────────────────────────────────────────

/** Routes that require authentication when accessed via API */
const PROTECTED_PREFIXES = [
  "/api/offers",
  "/api/contracts",
  "/api/files",
  "/api/settings",
];

/** Routes that are always public (no auth required) */
const PUBLIC_PREFIXES = [
  "/api/tenders",
  "/api/search",
  "/api/nomenclature",
  "/api/ted",
  "/api/config",
  "/api/docs",
  "/api/auth",
];

// ──────────────────────────────────────────────
// In-Memory Sliding Window Rate Limiter
// ──────────────────────────────────────────────
// 100 requests per minute per IP for API routes.
// Set RATE_LIMIT_RPM in .env.local to override.
// ──────────────────────────────────────────────

const rateLimitWindow = 60_000; // 1 minute
const rateLimitMap = new Map<string, number[]>();

// Clean up stale entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of rateLimitMap.entries()) {
    const active = timestamps.filter((t) => now - t < rateLimitWindow);
    if (active.length === 0) rateLimitMap.delete(key);
    else rateLimitMap.set(key, active);
  }
}, 5 * 60_000);

function checkRateLimit(ip: string, maxRpm: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) || []).filter(
    (t) => now - t < rateLimitWindow
  );
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);

  return {
    allowed: timestamps.length <= maxRpm,
    remaining: Math.max(0, maxRpm - timestamps.length),
  };
}

// ──────────────────────────────────────────────
// Middleware
// ──────────────────────────────────────────────

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only apply to API routes
  if (!pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  // ─── Rate Limiting ────────────────────────────
  const maxRpm = Number(process.env.RATE_LIMIT_RPM) || 100;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const { allowed, remaining } = checkRateLimit(ip, maxRpm);

  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": "60",
          "X-RateLimit-Limit": String(maxRpm),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // ─── Authentication ───────────────────────────
  const apiSecret = process.env.API_AUTH_SECRET;

  // If no secret is configured, skip auth (dev mode)
  if (apiSecret) {
    const isProtected = PROTECTED_PREFIXES.some((prefix) =>
      pathname.startsWith(prefix)
    );

    if (isProtected) {
      const authHeader = request.headers.get("authorization");

      // API key auth: Authorization: Bearer <secret>
      if (authHeader) {
        const token = authHeader.replace(/^Bearer\s+/i, "");
        if (token !== apiSecret) {
          return NextResponse.json(
            { error: "Invalid API key" },
            { status: 401 }
          );
        }
      } else {
        // Browser requests: check Origin/Referer for same-origin
        const origin = request.headers.get("origin");
        const referer = request.headers.get("referer");
        const host = request.headers.get("host");

        const isSameOrigin =
          (origin && host && new URL(origin).host === host) ||
          (referer && host && new URL(referer).host === host);

        if (!isSameOrigin) {
          return NextResponse.json(
            {
              error: "Authentication required. Provide Authorization: Bearer <API_AUTH_SECRET> header.",
            },
            { status: 401 }
          );
        }
      }
    }
  }

  // ─── Add rate limit headers ───────────────────
  const response = NextResponse.next();
  response.headers.set("X-RateLimit-Limit", String(maxRpm));
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
