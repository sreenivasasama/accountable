import type { Stage, Status } from "../lib/stages";

export type Organization = {
  id: number;
  name: string;
  website: string;
  industry: string;
  notes: string;
};
export type OrganizationRow = Organization & { contact_count: number; deal_count: number };
export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] };

export type Contact = {
  id: number;
  organization_id: number;
  organization_name: string;
  name: string;
  email: string;
  phone: string;
  job_title: string;
  status: Status;
};
export type ContactDetail = Contact & { deals: Deal[] };

export type Deal = {
  id: number;
  organization_id: number;
  organization_name: string;
  contact_id: number;
  contact_name: string;
  name: string;
  stage: Stage;
  value_cents: number;
  probability: number;
  close_date: string;
  position: number;
};

export type ActivityType = "note" | "call" | "email";

/** A row in a timeline: an activity, or a read-only stage entry. */
export type Entry = {
  kind: "activity" | "stage";
  id: number;
  type: ActivityType | "stage";
  description: string;
  at: string;
  follow_up_date: string | null;
  done: boolean;
  contact_id: number | null;
  deal_id: number | null;
  subject: string;
};

export type Month = { month: string; count: number; revenue_cents: number };
export type Dashboard = {
  open_count: number;
  open_value_cents: number;
  expected_cents: number;
  won_this_month: Month;
  by_month: Month[];
  funnel: { stage: Stage; value_cents: number }[];
  follow_ups: Entry[];
  recent: Entry[];
};
