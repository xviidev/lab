import { defineConfig } from "vitest/config";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  resolve: {
    alias: {
      "@/lib/utils": fileURLToPath(
        new URL("./packages/ui/src/lib/utils.ts", import.meta.url),
      ),
    },
  },
  test: {
    pool: "threads",
    include: [
      "apps/*/src/**/*.test.{ts,tsx}",
      "packages/*/src/**/*.test.{ts,tsx}",
      "tests/pages/**/*.test.ts",
    ],
  },
});
