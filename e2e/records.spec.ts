import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { dialog, save, unique } from "./helpers";

const rows = (page: Page) => page.locator("tbody tr");
const search = (page: Page, text: string) =>
  page.getByRole("searchbox", { name: "Search" }).fill(text);

async function sortByName(page: Page) {
  await search(page, "");
  const header = page.getByRole("columnheader", { name: "Name" });
  const names = () => page.locator("tbody tr td:first-child").allInnerTexts();
  const sorted = async () =>
    (await names()).toSorted((a, b) => a.localeCompare(b, "en", { numeric: true }));
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  expect(await names()).toEqual(await sorted());
  await header.getByRole("button").click();
  await expect(header).toHaveAttribute("aria-sort", "descending");
  expect(await names()).toEqual((await sorted()).toReversed());
}

async function editAndDelete(page: Page, kind: string, name: string) {
  const renamed = `${name} edited`;
  await search(page, name);
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await dialog(page).getByLabel("Name", { exact: true }).fill(renamed);
  await save(page);
  await page.reload();
  await search(page, renamed);
  await expect(rows(page)).toHaveCount(1);

  await page.getByRole("button", { name: `Delete ${renamed}` }).click();
  await expect(dialog(page)).toContainText(`Deleting ${renamed} also deletes`);
  await dialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole("button", { name: `Delete ${renamed}` }).click();
  await dialog(page)
    .getByRole("button", { name: `Delete ${kind}` })
    .click();
  await expect(page.getByText("No matches.")).toBeVisible();
  await page.reload();
  await search(page, renamed);
  await expect(page.getByText("No matches.")).toBeVisible();
}

test("organizations: add, search, sort, edit and delete", async ({ page }) => {
  const name = unique("Zephyr");
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await dialog(page).getByLabel("Name").fill(name);
  await dialog(page).getByLabel("Industry").fill("Testing");
  await save(page);
  await page.reload();
  await search(page, name.toUpperCase());
  await expect(rows(page)).toHaveCount(1);
  await sortByName(page);
  await editAndDelete(page, "organization", name);
});

test("contacts: add with a new organization, search, sort, edit and delete", async ({ page }) => {
  const name = unique("Zed");
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  await dialog(page).getByLabel("Name", { exact: true }).fill(name);
  await dialog(page).getByRole("button", { name: "Add new organization" }).click();
  await dialog(page).getByLabel("New organization name").fill(unique("Inline"));
  await dialog(page).getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog(page).getByRole("combobox", { name: /^Organization/ })).not.toHaveValue("");
  await save(page);
  await page.reload();
  await search(page, name);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText("Lead");
  await sortByName(page);
  await editAndDelete(page, "contact", name);
});

test("deals: add, search, sort, edit and delete", async ({ page }) => {
  const name = unique("Zero");
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await dialog(page).getByLabel("Name").fill(name);
  await dialog(page).getByLabel("Organization").selectOption({ label: "Alder & Co" });
  await dialog(page).getByLabel("Main contact").selectOption({ index: 1 });
  await dialog(page).getByLabel("Value (US$)").fill("12,500.50");
  await dialog(page).getByLabel("Close date").fill("2026-09-01");
  await save(page);
  await page.reload();
  await search(page, name);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText("US$12,500.50");
  await expect(rows(page)).toContainText("10%");
  await sortByName(page);
  await editAndDelete(page, "deal", name);
});

test("a main contact cannot be deleted", async ({ page }) => {
  await page.goto("/deals");
  const contact = await page.locator("tbody tr td:nth-child(3)").first().innerText();
  await page.goto("/contacts");
  await search(page, contact);
  await page.getByRole("button", { name: `Delete ${contact}` }).click();
  await expect(dialog(page)).toContainText("cannot be deleted");
  await expect(dialog(page).getByRole("button", { name: "Delete contact" })).toHaveCount(0);
});
