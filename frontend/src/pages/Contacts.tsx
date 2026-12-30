import { useState } from "react";
import { useApi } from "../api/client";
import type { Contact } from "../api/types";
import { ContactForm } from "../components/ContactForm";
import { DataTable } from "../components/DataTable";
import { DeleteContact } from "../components/Deletes";
import ui from "../components/ui.module.css";
import { label, STATUSES, type Status } from "../lib/stages";
import type { Column } from "../lib/table";

export const columns: Column<Contact>[] = [
  { header: "Name", text: (c) => c.name },
  { header: "Organization", text: (c) => c.organization_name },
  { header: "Job title", text: (c) => c.job_title },
  { header: "Email", text: (c) => c.email },
  { header: "Phone", text: (c) => c.phone },
  { header: "Status", text: (c) => label(c.status), sort: (c) => STATUSES.indexOf(c.status) },
];

export function Contacts() {
  const { data } = useApi<Contact[]>("/contacts");
  const [status, setStatus] = useState<Status | "all">("all");
  const [form, setForm] = useState<{ record?: Contact } | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  return (
    <>
      <div className={ui.header}>
        <h1>Contacts</h1>
        <button className={ui.primary} onClick={() => setForm({})}>
          Add contact
        </button>
      </div>
      <DataTable
        rows={status === "all" ? data : data?.filter((c) => c.status === status)}
        columns={columns}
        name={(c) => c.name}
        link={(c) => `/contacts/${c.id}`}
        onEdit={(record) => setForm({ record })}
        onDelete={setDeleting}
        empty="There are no contacts to show."
        filters={
          <div className={ui.segments} role="group" aria-label="Status">
            {(["all", ...STATUSES] as const).map((s) => (
              <button
                key={s}
                className={ui.small}
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
              >
                {label(s)}
              </button>
            ))}
          </div>
        }
      />
      {form && <ContactForm contact={form.record} onClose={() => setForm(null)} />}
      {deleting && <DeleteContact record={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
