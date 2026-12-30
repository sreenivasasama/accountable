import { useState } from "react";
import { Link, useParams } from "react-router";
import { useApi } from "../api/client";
import type { Deal as DealRecord } from "../api/types";
import { LateMark, StageLabel } from "../components/Badges";
import { DealForm } from "../components/DealForm";
import { RecordPage } from "../components/RecordPage";
import { Timeline } from "../components/Timeline";
import ui from "../components/ui.module.css";
import { isLate } from "../lib/board";
import { formatDate } from "../lib/dates";
import { money } from "../lib/format";
import { isClosed } from "../lib/stages";

export function Deal() {
  const query = useApi<DealRecord>(`/deals/${useParams().id}`);
  const [editing, setEditing] = useState(false);
  const record = query.data;
  return (
    <RecordPage query={query} title={record?.name} onEdit={() => setEditing(true)}>
      {record && (
        <div className={ui.record}>
          <section className={ui.panel} aria-label="Details">
            <dl className={ui.details}>
              <dt>Organization</dt>
              <dd>
                <Link to={`/organizations/${record.organization_id}`}>
                  {record.organization_name}
                </Link>
              </dd>
              <dt>Main contact</dt>
              <dd>
                <Link to={`/contacts/${record.contact_id}`}>{record.contact_name}</Link>
              </dd>
              <dt>Stage</dt>
              <dd>
                <StageLabel stage={record.stage} />
              </dd>
              <dt>Value</dt>
              <dd className="mono">{money(record.value_cents)}</dd>
              <dt>Probability</dt>
              <dd className="mono">{record.probability}%</dd>
              <dt>{isClosed(record.stage) ? "Closed" : "Expected close"}</dt>
              <dd>
                {formatDate(record.close_date)} {isLate(record) && <LateMark />}
              </dd>
            </dl>
          </section>
          <Timeline path={`/deals/${record.id}/timeline`} owner={{ deal_id: record.id }} />
        </div>
      )}
      {editing && <DealForm deal={record} onClose={() => setEditing(false)} />}
    </RecordPage>
  );
}
