import { useState } from "react";
import { Link, useParams } from "react-router";
import { useApi } from "../api/client";
import type { ContactDetail } from "../api/types";
import { ContactForm } from "../components/ContactForm";
import { DealList } from "../components/DealList";
import { RecordPage } from "../components/RecordPage";
import { Timeline } from "../components/Timeline";
import ui from "../components/ui.module.css";
import { label } from "../lib/stages";

export function Contact() {
  const query = useApi<ContactDetail>(`/contacts/${useParams().id}`);
  const [editing, setEditing] = useState(false);
  const record = query.data;
  return (
    <RecordPage query={query} title={record?.name} onEdit={() => setEditing(true)}>
      {record && (
        <div className={ui.record}>
          <div className={ui.stack}>
            <section className={ui.panel} aria-label="Details">
              <dl className={ui.details}>
                <dt>Organization</dt>
                <dd>
                  <Link to={`/organizations/${record.organization_id}`}>
                    {record.organization_name}
                  </Link>
                </dd>
                <dt>Status</dt>
                <dd>{label(record.status)}</dd>
                <dt>Job title</dt>
                <dd>{record.job_title}</dd>
                <dt>Email</dt>
                <dd>{record.email}</dd>
                <dt>Phone</dt>
                <dd>{record.phone}</dd>
              </dl>
            </section>
            <DealList deals={record.deals} />
          </div>
          <Timeline path={`/contacts/${record.id}/timeline`} owner={{ contact_id: record.id }} />
        </div>
      )}
      {editing && <ContactForm contact={record} onClose={() => setEditing(false)} />}
    </RecordPage>
  );
}
