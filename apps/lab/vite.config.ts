import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";
import { relayDev } from "./relay-dev.ts";
export default defineConfig({
  plugins: [react(), tailwindcss(), relayDev(), VitePWA({
    registerType: "prompt",
    injectRegister: false,
    manifest: {
      id: "/",
      name: "Evetry Lab",
      short_name: "Evetry Lab",
      description: "Forma, Spark, Reel, dan Still.",
      lang: "id",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#4f35c8",
      icons: [
        { src: "/favicon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/favicon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      ],
    },
    workbox: {
      // Include lazy editors, workers, artwork fonts and bundled references.
      globPatterns: ["**/*.{html,js,css,woff,woff2,wasm,png,jpg,jpeg,webp,gif,svg,ico,flac}"],
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      navigateFallback: "index.html",
      // Cloudflare must receive the Vault login callback even in the installed PWA.
      navigateFallbackDenylist: [/^\/(?:api|vault|cdn-cgi)(?:[/?]|$)/],
      cleanupOutdatedCaches: true,
      // Never interrupt an editor or export by activating a waiting update.
      skipWaiting: false,
      clientsClaim: true,
    },
  })],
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
