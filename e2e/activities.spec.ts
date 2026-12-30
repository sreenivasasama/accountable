import { expect, test } from "./fixtures";
import { dialog, makeDeal, save, unique } from "./helpers";

test("log, edit, finish and delete activities, with stage entries", async ({ page }) => {
  const { contact, deal } = await makeDeal(page);
  const text = unique("Ring back");
  await page.goto(`/deals/${deal.id}`);
  const timeline = page.getByRole("region", { name: "Timeline" });
  await page.getByRole("button", { name: "Log activity" }).click();
  await dialog(page).getByLabel("Type").selectOption("call");
  await dialog(page).getByLabel("Description").fill(text);
  await dialog(page).getByLabel("When it happened").fill("2026-06-01T09:00");
  await dialog(page).getByLabel("Follow-up date").fill("2026-06-10");
  await save(page);
  await expect(timeline.getByRole("listitem")).toContainText([text]);
  await expect(timeline).toContainText("Overdue");

  await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  await dialog(page).getByLabel("Stage").selectOption("qualified");
  await save(page);
  // Newest first.
  await expect(timeline.getByRole("listitem")).toContainText(["Moved from New to Qualified", text]);

  await page.getByRole("button", { name: `Edit ${text}` }).click();
  await dialog(page).getByLabel("Description").fill(`${text} today`);
  await save(page);
  await expect(timeline).toContainText(`${text} today`);

  await page.goto(`/contacts/${contact.id}`);
  await expect(timeline.getByRole("listitem")).toContainText(["Moved from New to Qualified", text]);
  await timeline.getByRole("button", { name: "Done", exact: true }).click();
  await expect(timeline).toContainText("done");
  await expect(timeline).not.toContainText("Overdue");

  await page.getByRole("button", { name: `Delete ${text} today` }).click();
  await dialog(page).getByRole("button", { name: "Delete activity" }).click();
  await expect(timeline).not.toContainText(text);
});

test("a follow-up can be marked done from the dashboard", async ({ page }) => {
  const { contact } = await makeDeal(page);
  const text = unique("Send quote");
  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await dialog(page).getByLabel("Description").fill(text);
  await dialog(page).getByLabel("Follow-up date").fill("2026-06-15");
  await save(page);
  await page.goto("/");
  const followUps = page.getByRole("region", { name: "Follow-ups" });
  await expect(followUps.getByRole("listitem").filter({ hasText: text })).toContainText(
    "Due today",
  );
  await followUps.getByRole("button", { name: `Done: ${text}` }).click();
  await expect(followUps).not.toContainText(text);
});
