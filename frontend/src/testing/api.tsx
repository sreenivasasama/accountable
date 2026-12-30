import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { vi } from "vitest";
import type { Contact, Deal, Entry, OrganizationRow } from "../api/types";

export type Call = { method: string; path: string; body?: unknown };

/** Stands in for the server: answers from `routes` ("GET /deals") and records every change. */
export function fakeApi(routes: Record<string, unknown>) {
  const changes: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const path = url.replace(/^\/api/, "");
    if (method !== "GET")
      changes.push({ method, path, body: init?.body && JSON.parse(String(init.body)) });
    const found = routes[`${method} ${path}`];
    if (found instanceof Response) return found.clone();
    if (method === "DELETE") return new Response(null, { status: 204 });
    if (found === undefined && method === "GET")
      return Response.json({ message: "That record no longer exists." }, { status: 404 });
    return Response.json(found ?? {});
  });
  return changes;
}

/** Renders a screen at an address, with a new cache. */
export function show(element: React.ReactNode, at = "/", route = "*") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path={route} element={element} />
          {route !== "*" && <Route path="*" element={<p>Another page</p>} />}
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, user: userEvent.setup() };
}

export const dialog = () => within(screen.getByRole("dialog"));
export const rowNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.querySelector("td")!.textContent);

export const organization = (fields: Partial<OrganizationRow> = {}): OrganizationRow => ({
  id: 1,
  name: "Acme",
  website: "acme.example",
  industry: "Retail",
  notes: "",
  contact_count: 1,
  deal_count: 1,
  ...fields,
});

export const contact = (fields: Partial<Contact> = {}): Contact => ({
  id: 1,
  organization_id: 1,
  organization_name: "Acme",
  name: "Ana",
  email: "ana@example.com",
  phone: "555",
  job_title: "Buyer",
  status: "lead",
  ...fields,
});

export const deal = (fields: Partial<Deal> = {}): Deal => ({
  id: 1,
  organization_id: 1,
  organization_name: "Acme",
  contact_id: 1,
  contact_name: "Ana",
  name: "Portal",
  stage: "new",
  value_cents: 100_000,
  probability: 10,
  close_date: "2999-01-01",
  position: 0,
  ...fields,
});

export const entry = (fields: Partial<Entry> = {}): Entry => ({
  kind: "activity",
  id: 1,
  type: "call",
  description: "Rang about scope",
  at: "2020-01-02T10:00:00+00:00",
  follow_up_date: null,
  done: false,
  contact_id: 1,
  deal_id: null,
  subject: "Ana",
  ...fields,
});
