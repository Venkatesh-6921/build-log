import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev serves from / ; the built site is served from /build-log/ on GitHub Pages.
// The build lands in docs/ because Pages publishes that folder from main, which
// keeps the site deployable with a plain `npm run build` and no workflow file.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === "build" ? "/build-log/" : "/",
  build: {
    outDir: "docs",
    emptyOutDir: true,
  },
}));
