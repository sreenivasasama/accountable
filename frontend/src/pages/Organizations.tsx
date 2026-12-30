import { useState } from "react";
import { useApi } from "../api/client";
import type { OrganizationRow } from "../api/types";
import { DataTable } from "../components/DataTable";
import { DeleteOrganization } from "../components/Deletes";
import { OrganizationForm } from "../components/OrganizationForm";
import ui from "../components/ui.module.css";
import type { Column } from "../lib/table";

const columns: Column<OrganizationRow>[] = [
  { header: "Name", text: (o) => o.name },
  { header: "Industry", text: (o) => o.industry },
  { header: "Website", text: (o) => o.website },
  {
    header: "Contacts",
    text: (o) => String(o.contact_count),
    sort: (o) => o.contact_count,
    numeric: true,
  },
  { header: "Deals", text: (o) => String(o.deal_count), sort: (o) => o.deal_count, numeric: true },
];

export function Organizations() {
  const { data } = useApi<OrganizationRow[]>("/organizations");
  const [form, setForm] = useState<{ record?: OrganizationRow } | null>(null);
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null);
  return (
    <>
      <div className={ui.header}>
        <h1>Organizations</h1>
        <button className={ui.primary} onClick={() => setForm({})}>
          Add organization
        </button>
      </div>
      <DataTable
        rows={data}
        columns={columns}
        name={(o) => o.name}
        link={(o) => `/organizations/${o.id}`}
        onEdit={(record) => setForm({ record })}
        onDelete={setDeleting}
        empty="There are no organizations yet."
      />
      {form && <OrganizationForm organization={form.record} onClose={() => setForm(null)} />}
      {deleting && <DeleteOrganization record={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
