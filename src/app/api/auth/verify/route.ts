import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/auth/verify
 *
 * Verifies an API key and returns auth status.
 * Useful for external API consumers to test their credentials.
 *
 * Header: Authorization: Bearer <API_AUTH_SECRET>
 */
export async function POST(request: NextRequest) {
  const apiSecret = process.env.API_AUTH_SECRET;

  if (!apiSecret) {
    return NextResponse.json({
      authenticated: true,
      message: "No API_AUTH_SECRET configured — authentication is disabled",
    });
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return NextResponse.json(
      { authenticated: false, error: "Missing Authorization header" },
      { status: 401 }
    );
  }

  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (token !== apiSecret) {
    return NextResponse.json(
      { authenticated: false, error: "Invalid API key" },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    message: "API key is valid",
  });
}

/**
 * GET /api/auth/verify
 *
 * Returns whether authentication is enabled.
 */
export async function GET() {
  return NextResponse.json({
    authEnabled: !!process.env.API_AUTH_SECRET,
    message: process.env.API_AUTH_SECRET
      ? "API key authentication is enabled. Protected routes require Authorization: Bearer <key>"
      : "Authentication is disabled. Set API_AUTH_SECRET in .env.local to enable.",
  });
}
