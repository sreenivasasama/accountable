import { useState } from "react";
import { api, useApi, useSave } from "../api/client";
import type { Entry } from "../api/types";
import { formatDate, formatTime } from "../lib/dates";
import { label } from "../lib/stages";
import { ActivityForm, type Owner } from "./ActivityForm";
import { DueMark } from "./Badges";
import { ConfirmDelete } from "./ConfirmDelete";
import ui from "./ui.module.css";

export function useMarkDone() {
  return useSave((id: number) => api(`/activities/${id}`, "PATCH", { done: true }));
}

export function Timeline({ path, owner }: { path: string; owner: Owner }) {
  const { data } = useApi<Entry[]>(path);
  const [form, setForm] = useState<{ entry?: Entry } | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const done = useMarkDone();

  return (
    <section className={ui.panel} aria-label="Timeline">
      <div className={ui.panelHead}>
        <h2>Timeline</h2>
        <button className={ui.primary} onClick={() => setForm({})}>
          Log activity
        </button>
      </div>
      {data?.length === 0 && <p className="muted">Nothing has been logged yet.</p>}
      <ul className={ui.list}>
        {data?.map((entry) => (
          <li key={`${entry.kind}-${entry.id}`} className={ui.row}>
            <span className="mono muted">{formatTime(entry.at)}</span>
            <strong>{label(entry.type)}</strong>
            <div className={ui.grow}>
              <div>{entry.description}</div>
              {entry.follow_up_date && (
                <small className="muted">
                  Follow up {formatDate(entry.follow_up_date)}
                  {entry.done ? ", done" : ""}
                </small>
              )}
            </div>
            {entry.follow_up_date && !entry.done && (
              <>
                <DueMark date={entry.follow_up_date} />
                <button className={ui.small} onClick={() => done.mutate(entry.id)}>
                  Done
                </button>
              </>
            )}
            {entry.kind === "activity" && (
              <>
                <button
                  className={ui.small}
                  aria-label={`Edit ${entry.description}`}
                  onClick={() => setForm({ entry })}
                >
                  Edit
                </button>
                <button
                  className={ui.small}
                  aria-label={`Delete ${entry.description}`}
                  onClick={() => setDeleting(entry)}
                >
                  Delete
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {form && <ActivityForm owner={owner} entry={form.entry} onClose={() => setForm(null)} />}
      {deleting && (
        <ConfirmDelete
          kind="activity"
          path={`/activities/${deleting.id}`}
          message={`Delete this ${deleting.type}: “${deleting.description}”?`}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
