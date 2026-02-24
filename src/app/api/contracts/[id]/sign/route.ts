import { NextRequest, NextResponse } from "next/server";
import { eopClient } from "@/lib/eop-client";
import { SignContractRequestSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = SignContractRequestSchema.parse(body);
    const result = await eopClient.signContract(id, data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
