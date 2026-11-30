import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// BASE lets the preview site host this app under /order/
export default defineConfig({
  base: process.env.BASE ?? "/",
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  // never ship source maps publicly — that's how this clone was recovered
  build: { sourcemap: false },
});
