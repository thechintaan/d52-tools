import { defineConfig, devices } from "@playwright/test";

// Visual + journey checks: the kit on the demo tool (:4173) and each real tool on its own port (Mosaic :4174).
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
  webServer: [
    { command: "pnpm --filter @d52/demo build && pnpm --filter @d52/demo preview", url: "http://localhost:4173", reuseExistingServer: !process.env.CI, timeout: 120_000 },
    { command: "pnpm --filter @d52/mosaic build && pnpm --filter @d52/mosaic preview", url: "http://localhost:4174", reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});
