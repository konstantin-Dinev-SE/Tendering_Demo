import { NextRequest, NextResponse } from "next/server";
import { tedClient } from "@/lib/ted-client";
import { TEDRenderRequestSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

/**
 * POST /api/ted/render
 *
 * Body (JSON):
 *   { "xml": "<notice-xml-string>", "format": "html" | "pdf" }
 *   OR
 *   { "publicationNumber": "87654-2026", "format": "html" | "pdf" }
 *
 * Returns TEDRenderResult (JSON with content field).
 * For PDF the content is base64-encoded.
 */
export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const body = TEDRenderRequestSchema.parse(raw);
    const format: "pdf" | "html" = body.format === "pdf" ? "pdf" : "html";
    const language = body.language;

    if (body.publicationNumber) {
      const result = await tedClient.renderNoticeByNumber(
        body.publicationNumber,
        format,
        language
      );
      return NextResponse.json(result);
    }

    if (body.xml) {
      const result = await tedClient.renderNotice(body.xml, format, language);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: 'Provide "xml" or "publicationNumber" in request body' },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Render failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
