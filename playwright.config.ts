import { defineConfig, devices } from "@playwright/test";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= "0";

const port = 4191;

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}",
  use: {
    baseURL: `http://127.0.0.1:${String(port)}`,
    trace: "retain-on-failure",
    locale: "es-ES",
  },
  projects: [
    { name: "chromium", testIgnore: "visual/**", use: { ...devices["Desktop Chrome"] } },
    {
      name: "firefox",
      testIgnore: "visual/**",
      use: {
        ...devices["Desktop Firefox"],
        headless: !process.env.CI,
      },
    },
    { name: "webkit", testIgnore: "visual/**", use: { ...devices["Desktop Safari"] } },
    { name: "pixel", testIgnore: "visual/**", use: { ...devices["Pixel 7"], deviceScaleFactor: 1 } },
    { name: "iphone", testIgnore: "visual/**", use: { ...devices["iPhone 15"], deviceScaleFactor: 1 } },
    {
      name: "visual",
      testMatch: "visual/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
    },
  ],
  webServer: {
    command: "npm run build:test && npm run preview:test",
    url: `http://127.0.0.1:${String(port)}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
