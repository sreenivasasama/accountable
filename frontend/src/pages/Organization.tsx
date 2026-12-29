import { useState } from "react";
import { Link, useParams } from "react-router";
import { useApi } from "../api/client";
import type { OrganizationDetail } from "../api/types";
import { DealList } from "../components/DealList";
import { OrganizationForm } from "../components/OrganizationForm";
import { RecordPage } from "../components/RecordPage";
import ui from "../components/ui.module.css";
import { label } from "../lib/stages";

export function Organization() {
  const query = useApi<OrganizationDetail>(`/organizations/${useParams().id}`);
  const [editing, setEditing] = useState(false);
  const record = query.data;
  return (
    <RecordPage query={query} title={record?.name} onEdit={() => setEditing(true)}>
      {record && (
        <div className={ui.record}>
          <section className={ui.panel} aria-label="Details">
            <dl className={ui.details}>
              <dt>Industry</dt>
              <dd>{record.industry}</dd>
              <dt>Website</dt>
              <dd>{record.website}</dd>
              <dt>Notes</dt>
              <dd>{record.notes}</dd>
            </dl>
          </section>
          <div className={ui.stack}>
            <section className={ui.panel} aria-label="Contacts">
              <div className={ui.panelHead}>
                <h2>Contacts</h2>
              </div>
              {!record.contacts.length && <p className="muted">No contacts.</p>}
              <ul className={ui.list}>
                {record.contacts.map((c) => (
                  <li key={c.id} className={ui.row}>
                    <Link className={ui.grow} to={`/contacts/${c.id}`}>
                      {c.name}
                    </Link>
                    <span className="muted">{c.job_title}</span>
                    <span>{label(c.status)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <DealList deals={record.deals} />
          </div>
        </div>
      )}
      {editing && <OrganizationForm organization={record} onClose={() => setEditing(false)} />}
    </RecordPage>
  );
}
