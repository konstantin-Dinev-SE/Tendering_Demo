import { NextRequest, NextResponse } from "next/server";
import { tedClient } from "@/lib/ted-client";
import { TEDValidateRequestSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

/**
 * POST /api/ted/validate
 *
 * Body (JSON):
 *   { "xml": "<notice-xml-string>" }
 *   OR
 *   { "publicationNumber": "87654-2026" }
 *
 * Returns TEDValidationResult.
 */
export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const body = TEDValidateRequestSchema.parse(raw);
    const language = body.language;

    if (body.publicationNumber) {
      const result = await tedClient.validateNoticeByNumber(body.publicationNumber, language);
      return NextResponse.json(result);
    }

    if (body.xml) {
      const result = await tedClient.validateNotice(body.xml, language);
      return NextResponse.json(result);
    }

    // Should not reach here due to Zod refine, but just in case
    return NextResponse.json(
      { error: 'Provide "xml" or "publicationNumber" in request body' },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Validation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
