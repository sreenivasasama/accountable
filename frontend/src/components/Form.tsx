import type { ApiError } from "../api/client";
import ui from "./ui.module.css";

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={ui.field}>
      <label className={ui.field}>
        {label}
        {children}
      </label>
      {error && (
        <span role="alert" className={ui.error}>
          {error}
        </span>
      )}
    </div>
  );
}

export function FormFooter({
  onClose,
  saving,
  error,
}: {
  onClose: () => void;
  saving: boolean;
  error: Error | null;
}) {
  return (
    <>
      {error && (
        <span role="alert" className={ui.error}>
          {error.message}
        </span>
      )}
      <div className={ui.footer}>
        <button type="button" className={ui.button} onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className={ui.primary} disabled={saving}>
          Save
        </button>
      </div>
    </>
  );
}

export const serverError = (error: Error | null, field: string) =>
  (error as ApiError | null)?.errors?.[field];

/** The fields that differ from where the form started, so an edit sends only what the user changed. */
export function changedFields<T extends object>(before: T, after: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(after).filter(([key, value]) => before[key as keyof T] !== value),
  ) as Partial<T>;
}
