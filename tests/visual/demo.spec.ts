import { expect, test } from "@playwright/test";

// Screenshots of the kit demo in both themes. A failing diff means the shared look changed:
// either a bug, or an intended change that needs `pnpm test:visual:update` in its own PR.
for (const theme of ["ink", "paper"] as const) {
  test(`kit demo looks right in ${theme}`, async ({ page }) => {
    await page.goto(`/?fresh&nopicker&theme=${theme}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot(`demo-${theme}.png`);
  });
}
