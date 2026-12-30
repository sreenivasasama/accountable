import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { contact, deal, dialog, entry, fakeApi, organization, show } from "../testing/api";
import { Contact } from "./Contact";
import { Deal } from "./Deal";
import { Organization } from "./Organization";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("an organization page lists its contacts and deals, and can be edited", async () => {
  fakeApi({
    "GET /organizations/1": { ...organization(), contacts: [contact()], deals: [deal()] },
  });
  const { user } = show(<Organization />, "/organizations/1", "/organizations/:id");
  expect(await screen.findByRole("heading", { level: 1, name: "Acme" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ana" }).getAttribute("href")).toBe("/contacts/1");
  expect(screen.getByRole("link", { name: "Portal" }).getAttribute("href")).toBe("/deals/1");
  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(dialog().getByText("Edit organization")).toBeTruthy();
});

test("an organization with nothing linked says so", async () => {
  fakeApi({ "GET /organizations/1": { ...organization(), contacts: [], deals: [] } });
  show(<Organization />, "/organizations/1", "/organizations/:id");
  expect(await screen.findByText("No contacts.")).toBeTruthy();
  expect(screen.getByText("No deals.")).toBeTruthy();
});

test("a record that has gone says so", async () => {
  fakeApi({});
  show(<Deal />, "/deals/9", "/deals/:id");
  expect((await screen.findByRole("alert")).textContent).toBe("That record no longer exists.");
});

test("a contact's timeline can be added to, edited, finished and deleted", async () => {
  const changes = fakeApi({
    "GET /contacts/1": { ...contact(), deals: [deal({ close_date: "2000-01-01" })] },
    "GET /contacts/1/timeline": [
      entry({ follow_up_date: "2000-01-01" }),
      entry({ id: 2, description: "Old promise", follow_up_date: "2000-01-01", done: true }),
      entry({ kind: "stage", type: "stage", description: "Moved from New to Qualified" }),
    ],
    "GET /organizations": [organization()],
  });
  const { user } = show(<Contact />, "/contacts/1", "/contacts/:id");
  expect(await screen.findByText("Overdue")).toBeTruthy();
  expect(screen.getByText(/, done/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Edit Moved from New to Qualified" })).toBeNull();

  await user.click(screen.getByRole("button", { name: "Done" }));

  await user.click(screen.getByRole("button", { name: "Log activity" }));
  await user.click(dialog().getByRole("button", { name: "Save" }));
  expect(dialog().getByText("Enter a description.")).toBeTruthy();
  await user.type(dialog().getByLabelText("Description"), "Sent terms");
  await user.click(dialog().getByRole("button", { name: "Save" }));

  await user.click(await screen.findByRole("button", { name: "Edit Rang about scope" }));
  await user.click(dialog().getByLabelText("Follow-up done"));
  await user.clear(dialog().getByLabelText("Follow-up date"));
  expect(dialog().queryByLabelText("Follow-up done")).toBeNull();
  await user.clear(dialog().getByLabelText("When it happened"));
  await user.type(dialog().getByLabelText("When it happened"), "2020-02-03T09:30");
  await user.click(dialog().getByRole("button", { name: "Save" }));

  await user.click(await screen.findByRole("button", { name: "Delete Rang about scope" }));
  await user.click(dialog().getByRole("button", { name: "Delete activity" }));

  expect(changes[0]).toEqual({ method: "PATCH", path: "/activities/1", body: { done: true } });
  expect(changes[1].body).toMatchObject({
    type: "note",
    description: "Sent terms",
    follow_up_date: null,
    contact_id: 1,
  });
  expect(changes[2].body).toEqual({
    happened_at: new Date("2020-02-03T09:30").toISOString(),
    follow_up_date: null,
    done: true,
  });
  expect(changes[3]).toEqual({ method: "DELETE", path: "/activities/1" });

  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(dialog().getByText("Edit contact")).toBeTruthy();
});

test("a deal page shows its figures, late mark and empty timeline", async () => {
  fakeApi({
    "GET /deals/1": deal({ close_date: "2000-01-01" }),
    "GET /deals/1/timeline": [],
    "GET /organizations": [organization()],
    "GET /contacts": [contact()],
  });
  const { user } = show(<Deal />, "/deals/1", "/deals/:id");
  expect(await screen.findByText("Nothing has been logged yet.")).toBeTruthy();
  expect(screen.getByText("US$1,000")).toBeTruthy();
  expect(screen.getByText("Expected close")).toBeTruthy();
  expect(screen.getByText("Late")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(dialog().getByText("Edit deal")).toBeTruthy();
});
