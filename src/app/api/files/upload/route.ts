import { NextRequest, NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";
import { isConfigured } from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    if (!isConfigured()) {
      return NextResponse.json(
        {
          error:
            "CAIS-EOP credentials not configured. Set CAIS_EOP_CLIENT_ID, CAIS_EOP_CLIENT_SECRET, CAIS_EOP_ORGANIZATION_GUID, and CAIS_EOP_USER_GUID in Settings.",
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided. Attach a file with the key 'file'." },
        { status: 400 }
      );
    }

    const result = await eopClient.uploadFile(formData);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
