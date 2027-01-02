import { localApi } from "./server/local.mjs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig(({ mode }) => ({
  base: mode === "offline" ? "./" : "/",
  server: {
    fs: { deny: ["**/.local/**", "**/.env*", "**/.git/**", "**/*.{crt,pem}"] },
  },
  build: {
    outDir: "dist/client",
    rollupOptions:
      mode === "offline" ? {} : { input: ["index.html", "admin.html"] },
  },
  plugins: [
    localApi,
    react(),
    tailwind(),
    mode === "offline" && viteSingleFile(),
  ],
}));
