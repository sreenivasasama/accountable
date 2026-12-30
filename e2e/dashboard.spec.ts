import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { amount, makeDeal, post, unique } from "./helpers";

const figure = (page: Page, name: string) => page.getByRole("region", { name }).locator("strong");

test("figures react to a won deal and a new follow-up", async ({ page }) => {
  await page.goto("/");
  await expect(figure(page, "Open pipeline")).toBeVisible();
  const read = async () => ({
    open: await amount(figure(page, "Open pipeline")),
    expected: await amount(figure(page, "Expected revenue")),
    revenue: await amount(figure(page, "Revenue won this month")),
    won: await amount(figure(page, "Deals won this month")),
  });
  const start = await read();
  const { deal } = await makeDeal(page);
  await page.reload();
  await expect
    .poll(read)
    .toEqual({ ...start, open: start.open + 10000, expected: start.expected + 1000 });

  const moved = await page.request.post(`/api/deals/${deal.id}/move`, {
    data: { stage: "won", position: 0 },
  });
  expect(moved.ok()).toBe(true);
  const text = unique("Say thanks");
  await post(page, "activities", {
    type: "email",
    description: text,
    deal_id: deal.id,
    follow_up_date: "2026-08-01",
  });
  await page.reload();
  await expect.poll(read).toEqual({ ...start, revenue: start.revenue + 10000, won: start.won + 1 });
  await expect(page.getByRole("region", { name: "Follow-ups" })).toContainText(text);
  await expect(page.getByRole("region", { name: "Recent activity" })).toContainText(
    "Moved from New to Won",
  );
});

test("shows a line chart, a bar chart and the pipeline funnel", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Revenue won by month" }).locator(".recharts-area-curve"),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Deals won by month" })
      .locator(".recharts-bar-rectangle")
      .first(),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Sales funnel" }).locator(".recharts-trapezoid"),
  ).toHaveCount(5);
});
