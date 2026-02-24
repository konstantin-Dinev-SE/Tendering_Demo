import { NextResponse } from "next/server";
import { tedClient } from "@/lib/ted-client";

/**
 * GET /api/ted/config
 *
 * Returns the TED integration status (whether the API key is configured).
 */
export async function GET() {
  return NextResponse.json({
    hasApiKey: tedClient.hasApiKey,
    searchAvailable: true, // always – no auth needed
    validationAvailable: tedClient.hasApiKey,
    visualisationAvailable: tedClient.hasApiKey,
  });
}
