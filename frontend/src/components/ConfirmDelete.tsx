import { api, useSave } from "../api/client";
import { Modal } from "./Modal";
import ui from "./ui.module.css";

type Props = {
  /** For example "organization". */
  kind: string;
  path: string;
  /** What will happen, once it is known. */
  message: React.ReactNode | undefined;
  blocked?: boolean;
  onClose: () => void;
};

export function ConfirmDelete({ kind, path, message, blocked, onClose }: Props) {
  const remove = useSave(() => api(path, "DELETE"));
  return (
    <Modal title={`Delete ${kind}`} onClose={onClose}>
      <div className={ui.form}>
        <div>{message ?? "Checking what is linked to it…"}</div>
        {remove.error && (
          <span role="alert" className={ui.error}>
            {remove.error.message}
          </span>
        )}
        <div className={ui.footer}>
          <button className={ui.button} onClick={onClose}>
            {blocked ? "Close" : "Cancel"}
          </button>
          {!blocked && (
            <button
              className={ui.danger}
              disabled={message === undefined || remove.isPending}
              onClick={() => remove.mutate(undefined, { onSuccess: onClose })}
            >
              Delete {kind}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;
