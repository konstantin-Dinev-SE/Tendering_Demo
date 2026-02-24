import { NextResponse } from "next/server";
import { getEopConfig, isConfigured } from "@/lib/constants";
import type { ConfigStatus } from "@/types/api";

export async function GET() {
  const cfg = getEopConfig();
  const tedApiKey = process.env.TED_API_KEY;
  
  const status: ConfigStatus = {
    configured: isConfigured(),
    baseUrl: cfg.baseUrl,
    hasClientId: !!cfg.clientId,
    hasClientSecret: !!cfg.clientSecret,
    hasOrgGuid: !!cfg.organizationGuid,
    hasUserGuid: !!cfg.userGuid,
    hasTedApiKey: !!tedApiKey,
  };

  return NextResponse.json(status);
}
