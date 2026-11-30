import { defineConfig, devices } from "@playwright/test";

// Visual + journey checks for the shared kit, run against the built demo tool (Phase 1 gate).
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "off" },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled" } },
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: { command: "pnpm --filter @d52/demo build && pnpm --filter @d52/demo preview", url: "http://localhost:4173", reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
