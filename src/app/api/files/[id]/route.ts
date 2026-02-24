import { NextRequest, NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";
import { isConfigured } from "@/lib/constants";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isConfigured()) {
      return NextResponse.json(
        {
          error:
            "CAIS-EOP credentials not configured. Set credentials in Settings to enable file operations.",
        },
        { status: 503 }
      );
    }

    const { id } = await params;
    const response = await eopClient.downloadFile(id);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Download failed: ${response.statusText}` },
        { status: response.status }
      );
    }

    const blob = await response.blob();
    return new NextResponse(blob, {
      headers: {
        "Content-Type": response.headers.get("Content-Type") || "application/octet-stream",
        "Content-Disposition": response.headers.get("Content-Disposition") || "attachment",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
