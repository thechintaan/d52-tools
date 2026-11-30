import { expect, test, type Page } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Mosaic's journeys (D11): first open, explore + undo, save/reopen, autosave, download, frame option, wrong file.
const URL = "http://localhost:4174";
const open = async (p: Page, q = "") => { await p.goto(`${URL}/?fresh&nopicker${q}`); await p.evaluate(() => document.fonts.ready); };
const status = (p: Page) => p.locator("[aria-live=polite]");
const size = (p: Page) => p.locator("section").getByText(/bricks · .* in total/); // the Size card note
const chip = (p: Page, name: string) => p.getByRole("button", { name, exact: true });

test.skip(({ isMobile }) => !!isMobile, "journeys run once, on desktop");

test("first open shows a finished sample", async ({ page }) => {
  await open(page);
  await expect(status(page)).toHaveText(/Sample/i);
  await expect(size(page)).toContainText("64 × 48 bricks");
  await expect(page.getByText("Fig. 01 — sunset-sample")).toBeVisible();
});

test("changes are undoable and redoable", async ({ page }) => {
  await open(page);
  await chip(page, "96").click();
  await expect(size(page)).toContainText("96 × 72");
  await expect(status(page)).toHaveText(/Unsaved/i);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(size(page)).toContainText("64 × 48");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(size(page)).toContainText("96 × 72");
});

test("shape crops and arrow keys reposition as one undo step each", async ({ page }) => {
  await open(page);
  await chip(page, "1:1").click();
  await expect(size(page)).toContainText("64 × 64");
  await expect(page.getByText("Drag the mosaic to reposition")).toBeVisible();
  await page.getByLabel(/^Mosaic\./).focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(chip(page, "1:1")).toHaveAttribute("aria-pressed", "true");
});

test("save, then reopen the project file", async ({ page }) => {
  await open(page);
  await chip(page, "Blue").click();
  await chip(page, "128").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save" }).click()]);
  expect(dl.suggestedFilename()).toBe("sunset-sample.brick");
  await expect(status(page)).toHaveText(/Saved/i);
  const path = join(tmpdir(), "m.brick"); await dl.saveAs(path);
  await open(page);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open" }).click();
  await (await chooser).setFiles(path);
  await expect(size(page)).toContainText("128 × 96");
  await expect(chip(page, "Blue")).toHaveAttribute("aria-pressed", "true");
});

test("autosave restores work after a reload", async ({ page }) => {
  await open(page);
  await chip(page, "Classic").click();
  await page.waitForTimeout(700);
  await page.goto(`${URL}/?nopicker`);
  await expect(status(page)).toHaveText(/Restored/i);
  await expect(chip(page, "Classic")).toHaveAttribute("aria-pressed", "true");
});

test("downloads PNG, JPEG and SVG, with or without the frame", async ({ page }) => {
  await open(page);
  for (const [fmt, ext] of [["PNG", "png"], ["JPEG", "jpg"], ["SVG", "svg"]]) {
    await page.getByLabel("Download format").selectOption(fmt);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    expect(dl.suggestedFilename()).toBe(`sunset-sample-mosaic.${ext}`);
  }
  await page.getByRole("switch", { name: "Include frame in download" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("sunset-sample-mosaic-no-frame.svg");
  await chip(page, "None").click();
  await expect(page.getByRole("switch", { name: "Include frame in download" })).toHaveCount(0);
});

test("an image file replaces the source", async ({ page }) => {
  await open(page);
  const png = Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 300; c.height = 600; const x = c.getContext("2d")!; x.fillStyle = "#0055BF"; x.fillRect(0, 0, 300, 600); return c.toDataURL("image/png").split(",")[1]; }), "base64");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Replace" }).click();
  await (await chooser).setFiles({ name: "tall-blue.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("Fig. 01 — tall-blue")).toBeVisible();
  await expect(size(page)).toContainText("32 × 64");
});
