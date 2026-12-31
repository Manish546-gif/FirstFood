import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwind(), mode === "offline" && viteSingleFile()],
}));
