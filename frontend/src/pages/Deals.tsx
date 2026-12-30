import { useState } from "react";
import { useApi } from "../api/client";
import type { Deal } from "../api/types";
import { LateMark, StageLabel } from "../components/Badges";
import { DataTable } from "../components/DataTable";
import { DealForm } from "../components/DealForm";
import { DeleteDeal } from "../components/Deletes";
import ui from "../components/ui.module.css";
import { isLate } from "../lib/board";
import { formatDate } from "../lib/dates";
import { money } from "../lib/format";
import { label, STAGES } from "../lib/stages";
import type { Column } from "../lib/table";

const columns: Column<Deal>[] = [
  { header: "Name", text: (d) => d.name },
  { header: "Organization", text: (d) => d.organization_name },
  { header: "Main contact", text: (d) => d.contact_name },
  {
    header: "Stage",
    text: (d) => label(d.stage),
    sort: (d) => STAGES.indexOf(d.stage),
    cell: (d) => <StageLabel stage={d.stage} />,
  },
  { header: "Value", text: (d) => money(d.value_cents), sort: (d) => d.value_cents, numeric: true },
  {
    header: "Probability",
    text: (d) => `${d.probability}%`,
    sort: (d) => d.probability,
    numeric: true,
  },
  {
    header: "Close date",
    text: (d) => formatDate(d.close_date),
    sort: (d) => d.close_date,
    cell: (d) => (
      <>
        {formatDate(d.close_date)} {isLate(d) && <LateMark />}
      </>
    ),
  },
];

export function Deals() {
  const { data } = useApi<Deal[]>("/deals");
  const [form, setForm] = useState<{ record?: Deal } | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  return (
    <>
      <div className={ui.header}>
        <h1>Deals</h1>
        <button className={ui.primary} onClick={() => setForm({})}>
          Add deal
        </button>
      </div>
      <DataTable
        rows={data && [...data].sort((a, b) => a.name.localeCompare(b.name))}
        columns={columns}
        name={(d) => d.name}
        link={(d) => `/deals/${d.id}`}
        onEdit={(record) => setForm({ record })}
        onDelete={setDeleting}
        late={(d) => isLate(d)}
        empty="There are no deals yet."
      />
      {form && <DealForm deal={form.record} onClose={() => setForm(null)} />}
      {deleting && <DeleteDeal record={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
