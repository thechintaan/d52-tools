import { expect, test, type Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The shared journeys every tool inherits from the kit (D11), exercised on the demo tool.
const open = async (p: Page, q = "") => { await p.goto(`/?fresh&nopicker${q}`); await p.evaluate(() => document.fonts.ready); };
const status = (p: Page) => p.locator("[aria-live=polite]");
const readout = (p: Page) => p.getByText(/dots · .* in total/);

test.skip(({ isMobile }) => !!isMobile, "journeys run once, on desktop");

test("first open shows a finished sample", async ({ page }) => {
  await open(page);
  await expect(status(page)).toHaveText(/Sample/i);
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  await expect(readout(page)).toContainText("48 × 36");
});

test("changes are undoable and redoable", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "64", exact: true }).click();
  await expect(readout(page)).toContainText("64 × 48");
  await expect(status(page)).toHaveText(/Unsaved/i);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(readout(page)).toContainText("48 × 36");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(readout(page)).toContainText("64 × 48");
});

test("save, then reopen the project file", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "1:1" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save" }).click()]);
  expect(dl.suggestedFilename()).toBe("sunset-sample.kitdemo");
  await expect(status(page)).toHaveText(/Saved/i);
  const path = join(tmpdir(), "p.kitdemo"); await dl.saveAs(path);
  await open(page);
  await expect(readout(page)).toContainText("48 × 36");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open" }).click();
  await (await chooser).setFiles(path);
  await expect(readout(page)).toContainText("48 × 48");
  await expect(status(page)).toHaveText(/Saved/i);
});

test("a wrong file explains itself", async ({ page }) => {
  await open(page);
  const dir = join(tmpdir(), "d52"); mkdirSync(dir, { recursive: true });
  const other = join(dir, "x.kitdemo"); writeFileSync(other, JSON.stringify({ tool: "brick-mosaic", version: 1, state: {} }));
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open" }).click();
  await (await chooser).setFiles(other);
  await expect(page.getByRole("alert")).toContainText("another tool (brick-mosaic)");
});

test("autosave restores work after a reload", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Square" }).click();
  await page.waitForTimeout(700);
  await page.goto("/?nopicker");
  await expect(status(page)).toHaveText(/Restored/i);
  await expect(page.getByRole("button", { name: "Square" })).toHaveAttribute("aria-pressed", "true");
});

test("downloads PNG, JPEG and SVG", async ({ page }) => {
  await open(page);
  for (const [fmt, ext] of [["PNG", "png"], ["JPEG", "jpg"], ["SVG", "svg"]]) {
    await page.getByLabel("Download format").selectOption(fmt);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    expect(dl.suggestedFilename()).toBe(`sunset-sample-halftone.${ext}`);
  }
});

test("theme toggle switches Ink and Paper and is remembered", async ({ page }) => {
  await open(page, "&theme=ink");
  await page.getByRole("button", { name: /Switch to Paper/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "paper");
  await page.goto("/?fresh&nopicker");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "paper");
});
