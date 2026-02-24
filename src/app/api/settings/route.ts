import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";
import { SettingsPayloadSchema, formatZodError } from "@/lib/validators";
import { z } from "zod";

const ALLOWED_KEYS = new Set([
  "CAIS_EOP_CLIENT_ID",
  "CAIS_EOP_CLIENT_SECRET",
  "CAIS_EOP_ORGANIZATION_GUID",
  "CAIS_EOP_USER_GUID",
  "TED_API_KEY",
]);

/**
 * Sanitize an env value to prevent .env file injection.
 * Strips newlines, carriage returns, and NUL bytes, then wraps in quotes
 * so that embedded `=` or `#` characters don't corrupt the file.
 */
function sanitizeEnvValue(value: string): string {
  // Remove characters that could break .env line structure
  const clean = value.replace(/[\r\n\0]/g, "").trim();
  // Wrap in double quotes, escaping any inner double quotes
  return `"${clean.replace(/"/g, '\\"')}"`;
}

export async function POST(request: NextRequest) {
  // ─── Guard: only allow in development mode ─────────────────
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { success: false, error: "Settings API is disabled in production" },
      { status: 403 }
    );
  }

  // ─── Guard: require a shared secret in non-trivial setups ──
  const settingsSecret = process.env.SETTINGS_API_SECRET;
  if (settingsSecret) {
    const authHeader = request.headers.get("x-settings-secret");
    if (authHeader !== settingsSecret) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
  }

  try {
    const raw = await request.json();

    // Zod-validate payload structure
    let body: z.infer<typeof SettingsPayloadSchema>;
    try {
      body = SettingsPayloadSchema.parse(raw);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json(formatZodError(err), { status: 400 });
      }
      throw err;
    }

    // Validate payload: only accept known keys with string values
    const settings: Partial<Record<string, string>> = {};
    for (const [key, value] of Object.entries(body)) {
      if (!ALLOWED_KEYS.has(key)) continue;
      if (typeof value !== "string") continue;
      // Skip empty strings — don't overwrite existing values with blanks
      if (value.trim() === "") continue;
      settings[key] = value;
    }

    if (Object.keys(settings).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid settings provided (empty values are ignored)" },
        { status: 400 }
      );
    }

    // Read current .env.local
    const envPath = join(process.cwd(), ".env.local");
    let envContent = "";
    
    try {
      const fs = require("fs");
      envContent = fs.readFileSync(envPath, "utf-8");
    } catch {
      // File doesn't exist, create from scratch
      envContent = "# CAIS-EOP API Configuration\n";
    }

    // Update each setting (only non-empty, sanitized values)
    const updateEnvVar = (key: string, value: string) => {
      const sanitized = sanitizeEnvValue(value);
      const regex = new RegExp(`^${key}=.*$`, "m");
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, `${key}=${sanitized}`);
      } else {
        envContent += `\n${key}=${sanitized}`;
      }
    };

    // Base URL (should always exist)
    if (!envContent.includes("CAIS_EOP_BASE_URL=")) {
      envContent += "\nCAIS_EOP_BASE_URL=https://testeop.uslugi.io";
    }

    for (const [key, value] of Object.entries(settings)) {
      if (value) updateEnvVar(key, value);
    }

    // Ensure scope is set
    if (!envContent.includes("CAIS_EOP_SCOPE=")) {
      envContent += "\nCAIS_EOP_SCOPE=nx1api";
    }

    // Write back to .env.local
    await writeFile(envPath, envContent.trim() + "\n", "utf-8");

    return NextResponse.json({ 
      success: true, 
      message: "Settings saved. Please restart the development server for changes to take effect." 
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save settings";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
