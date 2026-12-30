import type { Locator, Page } from "@playwright/test";
import { expect } from "./fixtures";

let n = 0;
/** A name no sample record or earlier test has. */
export const unique = (word: string) => `${word} ${Date.now() % 100000}-${++n}`;

export async function post(page: Page, path: string, data: object) {
  const response = await page.request.post(`/api/${path}`, { data });
  expect(response.ok(), await response.text()).toBe(true);
  return response.json();
}

/** An organization, a contact and a deal of the test's own. */
export async function makeDeal(page: Page, fields: object = {}) {
  const organization = await post(page, "organizations", { name: unique("Org") });
  const contact = await post(page, "contacts", {
    name: unique("Person"),
    organization_id: organization.id,
  });
  const deal = await post(page, "deals", {
    name: unique("Deal"),
    organization_id: organization.id,
    contact_id: contact.id,
    value_cents: 1_000_000,
    close_date: "2026-09-01",
    ...fields,
  });
  return { organization, contact, deal };
}

/** "US$12,500" as 12500. */
export const amount = async (locator: Locator) =>
  Number((await locator.innerText()).replace(/[^0-9.]/g, ""));

export const dialog = (page: Page) => page.getByRole("dialog");

export async function save(page: Page) {
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page)).toBeHidden();
}
