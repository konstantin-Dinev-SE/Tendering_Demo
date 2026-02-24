import { NextRequest, NextResponse } from "next/server";
import { unifiedSearch } from "@/lib/unified-search";
import { UnifiedSearchFiltersSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const filters = UnifiedSearchFiltersSchema.parse(body);
    const result = await unifiedSearch(filters);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
