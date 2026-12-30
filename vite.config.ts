import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  define: {
    "import.meta.env.VITE_COUNT_VISITS": JSON.stringify(
      process.env.VERCEL_ENV === "production" ? "yes" : "no",
    ),
  },
  server: { port: 5190, strictPort: true },
  preview: { port: 4190, strictPort: true },
  build: { target: "es2023", chunkSizeWarningLimit: 1100 },
});
