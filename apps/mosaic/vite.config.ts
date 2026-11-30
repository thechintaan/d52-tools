import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// BASE lets the preview site host this app under /demo/
export default defineConfig({ base: process.env.BASE ?? "/", plugins: [react(), tailwind()] });
