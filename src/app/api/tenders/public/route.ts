import { NextRequest, NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";
import { PaginationParamsSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = PaginationParamsSchema.parse({
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });
    const result = await eopClient.getPublicTenders(params.page, params.pageSize);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
