import { expect, test } from "./fixtures";
import { makeDeal } from "./helpers";

test("contacts can be filtered by status, with search", async ({ page }) => {
  await page.goto("/contacts");
  const statuses = () => page.locator("tbody tr td:nth-child(6)").allInnerTexts();
  await expect(page.locator("tbody tr").first()).toBeVisible();
  for (const status of ["Lead", "Qualified", "Customer"]) {
    await page.getByRole("button", { name: status, exact: true }).click();
    expect(new Set(await statuses())).toEqual(new Set([status]));
  }
  await page.getByRole("searchbox").fill("no such person");
  await expect(page.getByText("No matches.")).toBeVisible();
});

test("record pages link to each other", async ({ page }) => {
  const { organization, contact, deal } = await makeDeal(page);
  await page.goto(`/organizations/${organization.id}`);
  await expect(page.getByRole("region", { name: "Deals" })).toContainText(deal.name);
  await page.getByRole("link", { name: contact.name }).click();
  await expect(page.getByRole("heading", { level: 1, name: contact.name })).toBeVisible();
  await page.getByRole("link", { name: deal.name }).click();
  await expect(page.getByRole("heading", { level: 1, name: deal.name })).toBeVisible();
  await page
    .getByRole("region", { name: "Details" })
    .getByRole("link", { name: organization.name })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: organization.name })).toBeVisible();
});
