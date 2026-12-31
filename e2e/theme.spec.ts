import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { dialog } from "./helpers";

const LIGHT = { page: "rgb(240, 244, 245)", panel: "rgb(255, 255, 255)" };
const DARK = { page: "rgb(4, 35, 46)", panel: "rgb(0, 0, 0)" };

const toggle = (page: Page) => page.getByRole("switch", { name: "Dark mode" });
const link = (page: Page, name: string) => page.getByRole("navigation").getByRole("link", { name });

async function expectMode(page: Page, colors: typeof LIGHT) {
  await expect(page.locator("body")).toHaveCSS("background-color", colors.page);
  const panel = page.getByRole("region", { name: "Follow-ups" });
  await expect(panel).toHaveCSS("background-color", colors.panel);
}

test("light is the default, even when the device asks for dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(toggle(page)).not.toBeChecked();
  await expectMode(page, LIGHT);
});

test("the toggle is on every screen", async ({ page }) => {
  for (const path of [
    "/",
    "/organizations",
    "/organizations/1",
    "/contacts",
    "/contacts/1",
    "/deals",
    "/deals/1",
    "/pipeline",
    "/nowhere",
  ]) {
    await page.goto(path);
    await expect(toggle(page)).toBeVisible();
  }
});

test("the chosen mode survives a reload and moving between sections", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await expectMode(page, DARK);
  await page.reload();
  await expect(toggle(page)).toBeChecked();
  await expectMode(page, DARK);
  await link(page, "Deals").click();
  await link(page, "Dashboard").click();
  await expectMode(page, DARK);

  await toggle(page).press("Space");
  await expectMode(page, LIGHT);
  await page.reload();
  await expect(toggle(page)).not.toBeChecked();
  await expectMode(page, LIGHT);
});

test("a saved dark mode is painted before the app's script runs", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  // The app never starts, so only index.html and its stylesheet can color the page.
  await page.route("**/src/main.tsx", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await page.goto("/");
  await expect(page.locator("#root")).toBeEmpty();
  await expect(page.locator("body")).toHaveCSS("background-color", DARK.page);
});

test("dialogs, chart hover boxes and the Won column follow dark mode", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  const chart = page.getByRole("region", { name: "Revenue won by month" });
  await chart.locator(".recharts-surface").hover();
  await expect(chart.locator(".recharts-default-tooltip")).toHaveCSS("background-color", DARK.page);

  await link(page, "Deals").click();
  await page.getByRole("button", { name: "Add deal" }).click();
  await expect(dialog(page)).toHaveCSS("background-color", DARK.panel);
  await page.keyboard.press("Escape");

  await link(page, "Pipeline").click();
  const won = page.getByRole("region", { name: "Won", exact: true }).locator("header");
  await expect(won).toHaveCSS("background-color", "rgb(17, 138, 178)");
  await expect(won).toHaveCSS("color", "rgb(0, 0, 0)");
});
