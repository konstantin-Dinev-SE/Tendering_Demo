/**
 * Read EOP configuration from environment variables.
 * Returns a fresh snapshot on every call so that changes
 * made via the settings API (which writes to .env.local)
 * are picked up after a server restart without stale caching.
 */
export function getEopConfig() {
  return {
    baseUrl: process.env.CAIS_EOP_BASE_URL || "https://testeop.uslugi.io",
    clientId: process.env.CAIS_EOP_CLIENT_ID || "",
    clientSecret: process.env.CAIS_EOP_CLIENT_SECRET || "",
    organizationGuid: process.env.CAIS_EOP_ORGANIZATION_GUID || "",
    userGuid: process.env.CAIS_EOP_USER_GUID || "",
    scope: process.env.CAIS_EOP_SCOPE || "nx1api",
  } as const;
}

export function isConfigured(): boolean {
  const cfg = getEopConfig();
  return !!(
    cfg.clientId &&
    cfg.clientSecret &&
    cfg.organizationGuid &&
    cfg.userGuid
  );
}
