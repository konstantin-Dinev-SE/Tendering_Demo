import { NextRequest, NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";
import { TenderSearchFiltersSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const filters = TenderSearchFiltersSchema.parse(body);
    const result = await eopClient.searchTenders(filters);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
