import { expect, test } from "@playwright/test";

// Mosaic in both themes, desktop + mobile. Update only in a PR that intends a visual change.
const URL = "http://localhost:4174";
for (const theme of ["ink", "paper"] as const) {
  test(`mosaic looks right in ${theme}`, async ({ page }) => {
    await page.goto(`${URL}/?fresh&nopicker&theme=${theme}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await expect(page).toHaveScreenshot(`mosaic-${theme}.png`);
  });
}
