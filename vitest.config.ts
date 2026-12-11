import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= "0";

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      provider: "v8",
      include: ["src/domain/**/*.ts"],
      exclude: ["src/domain/**/*.test.ts"],
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: [
            "src/domain/**/*.test.ts",
            "src/theme/**/*.test.ts",
            "src/content/**/*.test.ts",
            "scripts/**/*.test.ts",
          ],
        },
      },
      {
        extends: true,
        ssr: {
          noExternal: ["@react-three/test-renderer", "@react-three/fiber"],
          resolve: { mainFields: ["module", "main"] },
        },
        test: {
          name: "scene",
          environment: "node",
          include: ["src/scene/**/*.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "ui",
          include: ["src/ui/**/*.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
