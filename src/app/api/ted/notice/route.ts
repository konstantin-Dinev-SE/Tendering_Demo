import { NextRequest, NextResponse } from "next/server";
import { tedClient } from "@/lib/ted-client";
import { TEDNoticeQuerySchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

/**
 * GET /api/ted/notice?id=87654-2026&format=xml|html|pdf|pdfs&lang=en
 *
 * Proxies TED single-notice download so the browser can access it
 * without CORS issues. Supports language-specific PDF/HTML downloads.
 *   format=pdf   → regular PDF in the requested language
 *   format=pdfs  → official signed PDF (only in original language)
 *   format=html  → HTML view
 *   format=xml   → raw XML (multilingual)
 */
export async function GET(request: NextRequest) {
  let id: string;
  let format: string;
  let lang: string;

  try {
    const parsed = TEDNoticeQuerySchema.parse({
      id: request.nextUrl.searchParams.get("id") ?? undefined,
      format: request.nextUrl.searchParams.get("format") ?? undefined,
      lang: request.nextUrl.searchParams.get("lang") ?? undefined,
    });
    id = parsed.id;
    format = parsed.format;
    lang = parsed.lang;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    return NextResponse.json({ error: '"id" query param required' }, { status: 400 });
  }

  try {
    switch (format) {
      case "xml": {
        const xml = await tedClient.getNoticeXml(id, lang);
        return new NextResponse(xml, {
          headers: { "Content-Type": "application/xml; charset=utf-8" },
        });
      }
      case "pdfs": {
        const buf = await tedClient.getNoticePdf(id, lang, true);
        return new NextResponse(Buffer.from(buf), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="${id}-signed-${lang}.pdf"`,
          },
        });
      }
      case "pdf": {
        const buf = await tedClient.getNoticePdf(id, lang);
        return new NextResponse(Buffer.from(buf), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="${id}-${lang}.pdf"`,
          },
        });
      }
      case "html":
      default: {
        const html = await tedClient.getNoticeHtml(id, lang);
        return new NextResponse(html, {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Fetch failed";
    // Detect specific TED errors for correct HTTP status codes
    const is404 = message.includes("not available") || message.includes("404") || message.includes("NOT_FOUND");
    return NextResponse.json(
      { error: message },
      { status: is404 ? 404 : 500 }
    );
  }
}
