import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { amount, dialog, makeDeal, save, unique } from "./helpers";

const column = (page: Page, stage: string) =>
  page.getByRole("region", { name: stage, exact: true });
const card = (page: Page, name: string) =>
  page.getByRole("listitem", { name: new RegExp(`^${name},`) });
const names = async (page: Page, stage: string) =>
  await column(page, stage).getByRole("listitem").getByRole("link").allInnerTexts();

/** Drag with real mouse steps and wait until the move is saved. */
async function drag(page: Page, from: Locator, to: Locator, offset = 0) {
  const saved = page.waitForResponse((r) => r.url().endsWith("/move"));
  const a = (await from.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + 30, { steps: 3 });
  const b = (await to.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 20 + offset, { steps: 12 });
  await page.mouse.up();
  expect((await saved).ok()).toBe(true);
}

test("dragging across and within columns is kept and changes the totals", async ({ page }) => {
  const first = await makeDeal(page, { stage: "qualified" });
  const second = await makeDeal(page, { stage: "proposal" });
  await page.goto("/pipeline");
  const expected = page.getByTestId("open-expected");
  await expect(card(page, first.deal.name)).toBeVisible();
  const before = await amount(expected);

  // To the top of Proposal: 25% becomes 50% of US$10,000.
  await drag(
    page,
    card(page, first.deal.name),
    column(page, "Proposal").getByRole("listitem").first(),
  );
  await expect.poll(() => amount(expected)).toBe(before + 2500);
  await expect
    .poll(async () => (await names(page, "Proposal")).slice(0, 2))
    .toEqual([first.deal.name, second.deal.name]);

  // Down one place in the same column.
  await drag(page, card(page, first.deal.name), card(page, second.deal.name), 10);
  await expect
    .poll(async () => (await names(page, "Proposal")).slice(0, 2))
    .toEqual([second.deal.name, first.deal.name]);
  await page.reload();
  await expect(card(page, first.deal.name)).toBeVisible();
  expect((await names(page, "Proposal")).slice(0, 2)).toEqual([second.deal.name, first.deal.name]);

  await page.goto("/deals");
  await page.getByRole("searchbox").fill(first.deal.name);
  await expect(page.locator("tbody tr")).toContainText("Proposal");
  await expect(page.locator("tbody tr")).toContainText("50%");
});

test("a card dropped at the bottom of a column stays there", async ({ page }) => {
  const { deal } = await makeDeal(page);
  await page.goto("/pipeline");
  await drag(
    page,
    card(page, deal.name),
    column(page, "Negotiation").getByRole("button", { name: "Add deal" }),
    -60,
  );
  await page.reload();
  await expect(card(page, deal.name)).toBeVisible();
  expect((await names(page, "Negotiation")).at(-1)).toBe(deal.name);
});

test("a deal added in a column starts at that stage, and late deals stand out", async ({
  page,
}) => {
  const { organization, contact } = await makeDeal(page);
  const name = unique("Column");
  await page.goto("/pipeline");
  await column(page, "Qualified").getByRole("button", { name: "Add deal" }).click();
  await expect(dialog(page).getByLabel("Stage")).toHaveValue("qualified");
  await dialog(page).getByLabel("Name").fill(name);
  await dialog(page).getByLabel("Organization").selectOption(String(organization.id));
  await dialog(page).getByLabel("Main contact").selectOption(String(contact.id));
  await dialog(page).getByLabel("Value (US$)").fill("500");
  await dialog(page).getByLabel("Close date").fill("2026-06-01");
  await save(page);
  await expect.poll(async () => (await names(page, "Qualified"))[0]).toBe(name);
  await expect(card(page, name)).toContainText("Late");
});

test("a move that fails puts the card back and says so", async ({ page, expectedErrors }) => {
  expectedErrors.push(/ERR_FAILED/);
  const { deal } = await makeDeal(page);
  await page.goto("/pipeline");
  await page.route("**/move", (route) => route.abort());
  const failed = page.waitForEvent("requestfailed");
  const a = (await card(page, deal.name).boundingBox())!;
  const b = (await column(page, "Lost").boundingBox())!;
  await page.mouse.move(a.x + 40, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(b.x + 40, b.y + 150, { steps: 15 });
  await page.mouse.up();
  await failed;
  await expect(page.getByRole("alert")).toHaveText("The change was not saved.");
  await expect(
    column(page, "New").getByRole("listitem", { name: new RegExp(deal.name) }),
  ).toBeVisible();
});

test("a click anywhere on a card opens the deal, and a short drag does not", async ({ page }) => {
  const { deal } = await makeDeal(page);
  await page.goto("/pipeline");
  const box = (await card(page, deal.name).boundingBox())!;
  // Picked up and put straight back.
  await page.mouse.move(box.x + 40, box.y + box.height - 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 52, box.y + box.height - 10, { steps: 3 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/pipeline$/);

  await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`));
});
