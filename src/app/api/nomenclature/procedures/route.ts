import { NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";

export async function GET() {
  try {
    const result = await eopClient.getProcedureTypes();
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
