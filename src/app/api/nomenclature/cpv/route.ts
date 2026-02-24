import { NextRequest, NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";
import { CPVSearchSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = CPVSearchSchema.parse({
      search: searchParams.get("search") ?? undefined,
    });
    const result = await eopClient.getCPVCodes(params.search);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
