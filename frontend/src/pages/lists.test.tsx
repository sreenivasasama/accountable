import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { contact, deal, dialog, fakeApi, organization, rowNames, show } from "../testing/api";
import { Contacts } from "./Contacts";
import { Deals } from "./Deals";
import { Organizations } from "./Organizations";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const organizations = [
  organization(),
  organization({ id: 2, name: "Bolt", contact_count: 4, deal_count: 0 }),
];

test("organizations can be sorted, searched and opened", async () => {
  fakeApi({ "GET /organizations": organizations });
  const { user } = show(<Organizations />, "/organizations", "/organizations");
  await screen.findByText("Bolt");
  const header = screen.getByRole("button", { name: "Contacts" });
  await user.click(header);
  await user.click(header);
  expect(rowNames()).toEqual(["Bolt", "Acme"]);
  await user.click(screen.getByRole("button", { name: /Name/ }));
  expect(rowNames()).toEqual(["Acme", "Bolt"]);
  await user.type(screen.getByLabelText("Search"), "zzz");
  expect(screen.getByText("No matches.")).toBeTruthy();
  await user.clear(screen.getByLabelText("Search"));
  await user.click(screen.getByText("Bolt"));
  expect(screen.getByText("Another page")).toBeTruthy();
});

test("an organization can be added, edited and deleted", async () => {
  const changes = fakeApi({
    "GET /organizations": organizations,
    "GET /organizations/1/delete-impact": { contacts: 1, deals: 2, activities: 1 },
  });
  const { user } = show(<Organizations />);
  await screen.findByText("Bolt");

  await user.click(screen.getByRole("button", { name: "Add organization" }));
  await user.click(dialog().getByRole("button", { name: "Save" }));
  expect(dialog().getByText("Enter a name.")).toBeTruthy();
  await user.type(dialog().getByLabelText("Name"), "Crane");
  await user.click(dialog().getByRole("button", { name: "Save" }));

  await user.click(await screen.findByRole("button", { name: "Edit Acme" }));
  await user.type(dialog().getByLabelText("Website"), ".au");
  await user.click(dialog().getByRole("button", { name: "Save" }));

  await user.click(await screen.findByRole("button", { name: "Delete Acme" }));
  expect(await dialog().findByText(/1 contact, 2 deals and 1 activity\./)).toBeTruthy();
  await user.click(dialog().getByRole("button", { name: "Delete organization" }));

  expect(changes).toEqual([
    {
      method: "POST",
      path: "/organizations",
      body: { name: "Crane", website: "", industry: "", notes: "" },
    },
    { method: "PATCH", path: "/organizations/1", body: { website: "acme.example.au" } },
    { method: "DELETE", path: "/organizations/1" },
  ]);
});

test("an empty list says so, and a refused save shows why", async () => {
  fakeApi({
    "GET /organizations": [],
    "POST /organizations": Response.json(
      { message: "Not saved.", errors: { name: "That name is taken." } },
      { status: 422 },
    ),
  });
  const { user } = show(<Organizations />);
  expect(await screen.findByText("There are no organizations yet.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Add organization" }));
  await user.type(dialog().getByLabelText("Name"), "Acme");
  await user.click(dialog().getByRole("button", { name: "Save" }));
  expect(await dialog().findByText("That name is taken.")).toBeTruthy();
  await user.click(dialog().getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("contacts are filtered by status, and edits send only what changed", async () => {
  const changes = fakeApi({
    "GET /contacts": [contact(), contact({ id: 2, name: "Ben", status: "customer" })],
    "GET /organizations": organizations,
  });
  const { user } = show(<Contacts />);
  await screen.findByText("Ben");
  await user.click(screen.getByRole("button", { name: "Customer" }));
  expect(rowNames()).toEqual(["Ben"]);
  await user.click(screen.getByRole("button", { name: "All" }));

  await user.click(screen.getByRole("button", { name: "Edit Ana" }));
  await screen.findByRole("option", { name: "Bolt" });
  await user.selectOptions(dialog().getByLabelText("Organization"), "Bolt");
  await user.click(dialog().getByRole("button", { name: "Save" }));
  expect(changes).toEqual([{ method: "PATCH", path: "/contacts/1", body: { organization_id: 2 } }]);

  await user.click(await screen.findByRole("button", { name: "Add contact" }));
  await user.click(dialog().getByRole("button", { name: "Add new organization" }));
  await user.click(dialog().getByRole("button", { name: "Add" }));
  await user.type(dialog().getByLabelText("New organization name"), "x");
  expect(changes).toHaveLength(1);
});

test("a main contact cannot be deleted, and another contact can", async () => {
  const changes = fakeApi({
    "GET /contacts": [contact(), contact({ id: 2, name: "Ben" })],
    "GET /contacts/1/delete-impact": {
      activities: 0,
      blocking_deals: [{ id: 1, name: "Portal" }],
    },
    "GET /contacts/2/delete-impact": { activities: 2, blocking_deals: [] },
  });
  const { user } = show(<Contacts />);
  await user.click(await screen.findByRole("button", { name: "Delete Ana" }));
  expect(await dialog().findByText("Portal")).toBeTruthy();
  expect(dialog().queryByRole("button", { name: "Delete contact" })).toBeNull();
  await user.click(dialog().getByRole("button", { name: "Close" }));

  await user.click(screen.getByRole("button", { name: "Delete Ben" }));
  expect(await dialog().findByText(/also deletes 2 activities/)).toBeTruthy();
  await user.click(dialog().getByRole("button", { name: "Delete contact" }));
  expect(changes).toEqual([{ method: "DELETE", path: "/contacts/2" }]);
});

test("deals list late ones, and can be edited, added and deleted", async () => {
  const changes = fakeApi({
    "GET /deals": [
      deal({ name: "Zed", id: 2, stage: "won", probability: 100 }),
      deal({ close_date: "2000-01-01" }),
    ],
    "GET /organizations": organizations,
    "GET /contacts": [contact()],
    "GET /deals/1/delete-impact": { activities: 1, stage_entries: 2 },
  });
  const { user } = show(<Deals />);
  await screen.findByText("Zed");
  expect(rowNames()).toEqual(["Portal", "Zed"]);
  expect(screen.getByText("Late")).toBeTruthy();
  for (const column of ["Stage", "Value", "Probability", "Close date"])
    await user.click(screen.getByRole("button", { name: new RegExp(`^${column}`) }));

  await user.click(screen.getByRole("button", { name: "Edit Portal" }));
  await screen.findByLabelText("Value (US$)");
  await user.clear(dialog().getByLabelText("Value (US$)"));
  await user.type(dialog().getByLabelText("Value (US$)"), "2,500");
  await user.clear(dialog().getByLabelText("Probability (%)"));
  await user.type(dialog().getByLabelText("Probability (%)"), "40");
  await user.click(dialog().getByRole("button", { name: "Save" }));

  await user.click(await screen.findByRole("button", { name: "Add deal" }));
  await user.type(await screen.findByLabelText("Name"), "New work");
  await user.selectOptions(dialog().getByLabelText("Organization"), "Acme");
  await user.selectOptions(dialog().getByLabelText("Main contact"), "Ana");
  await user.type(dialog().getByLabelText("Value (US$)"), "10");
  await user.type(dialog().getByLabelText("Close date"), "2999-02-01");
  await user.click(dialog().getByRole("button", { name: "Save" }));

  await user.click(await screen.findByRole("button", { name: "Delete Portal" }));
  expect(await dialog().findByText(/1 activity and 2 stage entries/)).toBeTruthy();
  await user.click(dialog().getByRole("button", { name: "Delete deal" }));

  expect(changes).toEqual([
    { method: "PATCH", path: "/deals/1", body: { probability: 40, value_cents: 250_000 } },
    {
      method: "POST",
      path: "/deals",
      body: {
        name: "New work",
        organization_id: 1,
        contact_id: 1,
        stage: "new",
        value_cents: 1000,
        close_date: "2999-02-01",
      },
    },
    { method: "DELETE", path: "/deals/1" },
  ]);
});
