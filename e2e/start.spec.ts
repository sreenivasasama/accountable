import { expect, test } from "./fixtures";

test("lands on the dashboard with sample data in every section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Open pipeline" })).toContainText("US$");
  await expect(
    page.getByRole("region", { name: "Follow-ups" }).getByRole("listitem").first(),
  ).toBeVisible();
  const nav = page.getByRole("navigation");
  for (const name of ["Organizations", "Contacts", "Deals"]) {
    await nav.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.locator("tbody tr").nth(5)).toBeVisible();
  }
  await nav.getByRole("link", { name: "Pipeline" }).click();
  for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"])
    await expect(
      page.getByRole("region", { name: stage }).getByRole("listitem").first(),
    ).toBeVisible();
});
