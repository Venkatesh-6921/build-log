import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Dev serves from / ; the built site is served from /build-log/ on GitHub Pages.
// The build lands in docs/ because Pages publishes that folder from main, which
// keeps the site deployable with a plain `npm run build` and no workflow file.
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "pwa-192.png", "pwa-512.png"],
      manifest: {
        name: "Build log",
        short_name: "Build log",
        description: "A quiet daily record of what you made.",
        theme_color: "#ecf0ee",
        background_color: "#ecf0ee",
        display: "standalone",
        start_url: "/build-log/",
        scope: "/build-log/",
        icons: [
          {
            src: "pwa-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: "/build-log/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  base: command === "build" ? "/build-log/" : "/",
  build: {
    outDir: "docs",
    emptyOutDir: true,
  },
}));
