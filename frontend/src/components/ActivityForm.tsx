import { useForm, useWatch } from "react-hook-form";
import { api, useSave } from "../api/client";
import type { ActivityType, Entry } from "../api/types";
import { localDateTime } from "../lib/dates";
import { label } from "../lib/stages";
import { changedFields, Field, FormFooter, serverError } from "./Form";
import { Modal } from "./Modal";
import ui from "./ui.module.css";

export type Owner = { contact_id: number } | { deal_id: number };

const initialValues = (entry?: Entry) => ({
  type: (entry?.type ?? "note") as ActivityType,
  description: entry?.description ?? "",
  happened_at: localDateTime(entry ? new Date(entry.at) : new Date()),
  follow_up_date: entry?.follow_up_date ?? "",
  done: entry?.done ?? false,
});

export function ActivityForm({
  owner,
  entry,
  onClose,
}: {
  owner: Owner;
  entry?: Entry;
  onClose: () => void;
}) {
  const initial = initialValues(entry);
  const { register, control, handleSubmit, formState } = useForm({ defaultValues: initial });
  const followUp = useWatch({ control, name: "follow_up_date" });
  const { errors } = formState;
  const save = useSave((values: typeof initial) => {
    const body: Record<string, unknown> = entry
      ? changedFields(initial, values)
      : { ...values, ...owner };
    if ("happened_at" in body) body.happened_at = new Date(values.happened_at).toISOString();
    if ("follow_up_date" in body) body.follow_up_date = values.follow_up_date || null;
    return entry ? api(`/activities/${entry.id}`, "PATCH", body) : api("/activities", "POST", body);
  });
  return (
    <Modal title={entry ? "Edit activity" : "Log activity"} onClose={onClose}>
      <form
        className={ui.form}
        noValidate
        onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onClose }))}
      >
        <Field label="Type">
          <select {...register("type")}>
            {["note", "call", "email"].map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Description"
          error={errors.description?.message ?? serverError(save.error, "description")}
        >
          <textarea
            rows={3}
            {...register("description", { validate: (v) => !!v.trim() || "Enter a description." })}
          />
        </Field>
        <div className={ui.pair}>
          <Field label="When it happened" error={errors.happened_at?.message}>
            <input
              type="datetime-local"
              {...register("happened_at", { required: "Say when it happened." })}
            />
          </Field>
          <Field label="Follow-up date">
            <input type="date" {...register("follow_up_date")} />
          </Field>
        </div>
        {entry && followUp && (
          <label className={ui.check}>
            <input type="checkbox" {...register("done")} /> Follow-up done
          </label>
        )}
        <FormFooter onClose={onClose} saving={save.isPending} error={save.error} />
      </form>
    </Modal>
  );
}
