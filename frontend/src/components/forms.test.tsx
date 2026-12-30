import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Contact, OrganizationRow } from "../api/types";
import { ContactForm } from "./ContactForm";
import { Fields } from "./DealForm";

const organizations = [
  { id: 1, name: "Acme" },
  { id: 2, name: "Bolt" },
] as OrganizationRow[];
const contacts = [
  { id: 1, name: "Ana", organization_id: 1 },
  { id: 2, name: "Ben", organization_id: 2 },
] as Contact[];

const show = (node: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);
const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("a new deal starts at its stage's probability and asks for what is missing", async () => {
  show(<Fields onClose={() => {}} organizations={organizations} contacts={contacts} />);
  expect([value("Stage"), value("Probability (%)")]).toEqual(["new", "10"]);
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  for (const message of [
    "Enter a name.",
    "Choose an organization.",
    "Choose a main contact.",
    "Enter a close date.",
  ])
    expect(screen.getByText(message)).toBeTruthy();
  expect(screen.getByText("Enter an amount of zero or more.")).toBeTruthy();
});

test("the main contact list follows the organization", async () => {
  show(<Fields onClose={() => {}} organizations={organizations} contacts={contacts} />);
  await userEvent.selectOptions(screen.getByLabelText("Organization"), "Bolt");
  const options = [...(screen.getByLabelText("Main contact") as HTMLSelectElement).options];
  expect(options.map((o) => o.text)).toEqual(["Choose a contact", "Ben"]);
});

test("Won fixes the probability", async () => {
  show(<Fields onClose={() => {}} organizations={organizations} contacts={contacts} />);
  await userEvent.selectOptions(screen.getByLabelText("Stage"), "Won");
  expect(value("Probability (%)")).toBe("100");
  expect((screen.getByLabelText("Probability (%)") as HTMLInputElement).disabled).toBe(true);
  expect(value("Close date")).not.toBe("");
});

test("an organization can be added from the contact form", async () => {
  const added = { id: 3, name: "Crane" };
  const list: object[] = [...organizations];
  vi.stubGlobal("fetch", async (_: string, init?: RequestInit) => {
    if (init?.method === "POST") list.push(added);
    return new Response(JSON.stringify(init?.method === "POST" ? added : list), { status: 200 });
  });
  show(<ContactForm onClose={() => {}} />);
  expect(value("Status")).toBe("lead");
  await userEvent.click(screen.getByRole("button", { name: "Add new organization" }));
  await userEvent.type(screen.getByLabelText("New organization name"), "Crane{Enter}");
  await vi.waitFor(() => expect(value("Organization")).toBe("3"));
});
