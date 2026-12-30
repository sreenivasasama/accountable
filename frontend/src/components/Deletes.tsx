import { useApi } from "../api/client";
import type { Contact, Deal, Organization } from "../api/types";
import { ConfirmDelete, plural } from "./ConfirmDelete";

export function DeleteOrganization({
  record,
  onClose,
}: {
  record: Organization;
  onClose: () => void;
}) {
  const { data } = useApi<{ contacts: number; deals: number; activities: number }>(
    `/organizations/${record.id}/delete-impact`,
  );
  const message =
    data &&
    `Deleting ${record.name} also deletes ${plural(data.contacts, "contact")}, ${plural(data.deals, "deal")} and ${plural(data.activities, "activity", "activities")}.`;
  return (
    <ConfirmDelete
      kind="organization"
      path={`/organizations/${record.id}`}
      message={message}
      onClose={onClose}
    />
  );
}

export function DeleteContact({ record, onClose }: { record: Contact; onClose: () => void }) {
  const { data } = useApi<{ activities: number; blocking_deals: { id: number; name: string }[] }>(
    `/contacts/${record.id}/delete-impact`,
  );
  const blocked = !!data?.blocking_deals.length;
  const message =
    data &&
    (blocked ? (
      <>
        {record.name} cannot be deleted while they are the main contact on these deals. Give each
        one another main contact, or delete it.
        <ul>
          {data.blocking_deals.map((d) => (
            <li key={d.id}>{d.name}</li>
          ))}
        </ul>
      </>
    ) : (
      `Deleting ${record.name} also deletes ${plural(data.activities, "activity", "activities")}.`
    ));
  return (
    <ConfirmDelete
      kind="contact"
      path={`/contacts/${record.id}`}
      message={message}
      blocked={blocked}
      onClose={onClose}
    />
  );
}

export function DeleteDeal({ record, onClose }: { record: Deal; onClose: () => void }) {
  const { data } = useApi<{ activities: number; stage_entries: number }>(
    `/deals/${record.id}/delete-impact`,
  );
  const message =
    data &&
    `Deleting ${record.name} also deletes ${plural(data.activities, "activity", "activities")} and ${plural(data.stage_entries, "stage entry", "stage entries")}.`;
  return (
    <ConfirmDelete kind="deal" path={`/deals/${record.id}`} message={message} onClose={onClose} />
  );
}
