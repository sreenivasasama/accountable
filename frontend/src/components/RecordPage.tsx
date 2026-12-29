import ui from "./ui.module.css";

type Props = {
  query: { data: unknown; error: Error | null };
  title: string | undefined;
  onEdit: () => void;
  children: React.ReactNode;
};

/** The heading of a record's page, and what to show while it loads or if it is gone. */
export function RecordPage({ query, title, onEdit, children }: Props) {
  if (query.error) return <p role="alert">{query.error.message}</p>;
  if (!query.data) return <p className="muted">Loading…</p>;
  return (
    <>
      <div className={ui.header}>
        <h1>{title}</h1>
        <button className={ui.button} onClick={onEdit}>
          Edit
        </button>
      </div>
      {children}
    </>
  );
}
