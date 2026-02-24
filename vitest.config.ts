import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    testTimeout: 120_000, // TED API tests include rate-limit delays + retries
    hookTimeout: 30_000,
    // Run test files sequentially to avoid TED API rate limits
    fileParallelism: false,
    sequence: {
      concurrent: false,
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
