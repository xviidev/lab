import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: [
      {
        find: "@/types",
        replacement: fileURLToPath(
          new URL("../../packages/core/src/types/index.ts", import.meta.url),
        ),
      },
      {
        find: "@/lib/utils",
        replacement: fileURLToPath(
          new URL("../../packages/ui/src/lib/utils.ts", import.meta.url),
        ),
      },
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
    ],
  },
  build: { outDir: "../../dist", emptyOutDir: true },
});
