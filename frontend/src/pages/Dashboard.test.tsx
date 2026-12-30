import { cleanup, screen, within } from "@testing-library/react";
import { cloneElement, type ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { entry, fakeApi, show } from "../testing/api";
import { Dashboard } from "./Dashboard";

// There is no layout here to measure, so the charts are given a size.
vi.mock("recharts", async (original) => ({
  ...(await original<typeof import("recharts")>()),
  ResponsiveContainer: ({
    children,
  }: {
    children: ReactElement<{ width: number; height: number }>;
  }) => cloneElement(children, { width: 600, height: 300 }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const month = (name: string, count: number) => ({
  month: name,
  count,
  revenue_cents: count * 100_000,
});
const figures = {
  open_count: 3,
  open_value_cents: 5_000_000,
  expected_cents: 2_000_000,
  won_this_month: month("2026-02", 2),
  by_month: [month("2026-01", 1), month("2026-02", 2)],
  funnel: ["new", "qualified", "proposal", "negotiation", "won"].map((stage, i) => ({
    stage,
    value_cents: (5 - i) * 100_000,
  })),
  follow_ups: [
    entry({ follow_up_date: "2000-01-01", contact_id: null, deal_id: 7, subject: "Acme: Portal" }),
  ],
  recent: [entry({ id: 2, description: "Sent terms" })],
};

test("shows the figures, charts and follow-ups, and marks one done", async () => {
  const changes = fakeApi({ "GET /dashboard": figures });
  const { user } = show(<Dashboard />);
  const tile = within(await screen.findByRole("region", { name: "Open pipeline" }));
  expect(tile.getByText("US$50,000")).toBeTruthy();
  expect(tile.getByText("3 open deals")).toBeTruthy();
  const funnel = within(screen.getByRole("region", { name: "Sales funnel" }));
  expect(funnel.getByText("Negotiation")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Acme: Portal" }).getAttribute("href")).toBe("/deals/7");
  expect(screen.getByRole("link", { name: "Ana" }).getAttribute("href")).toBe("/contacts/1");
  await user.click(screen.getByRole("button", { name: "Done: Rang about scope" }));
  expect(changes).toEqual([{ method: "PATCH", path: "/activities/1", body: { done: true } }]);
});

test("says when there is nothing to follow up", async () => {
  fakeApi({ "GET /dashboard": { ...figures, follow_ups: [] } });
  show(<Dashboard />);
  expect(await screen.findByText("Nothing to follow up.")).toBeTruthy();
});
