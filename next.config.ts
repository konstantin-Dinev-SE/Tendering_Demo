import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Silence turbopack multiple lockfiles warning
  // The parent directory has a lockfile but we use the local one
};

export default nextConfig;
