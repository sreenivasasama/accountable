import { useForm } from "react-hook-form";
import { api, useSave } from "../api/client";
import type { Organization } from "../api/types";
import { changedFields, Field, FormFooter, serverError } from "./Form";
import { Modal } from "./Modal";
import ui from "./ui.module.css";

export function OrganizationForm({
  organization,
  onClose,
}: {
  organization?: Organization;
  onClose: () => void;
}) {
  const initial = {
    name: organization?.name ?? "",
    website: organization?.website ?? "",
    industry: organization?.industry ?? "",
    notes: organization?.notes ?? "",
  };
  const { register, handleSubmit, formState } = useForm({ defaultValues: initial });
  const save = useSave((values: typeof initial) =>
    organization
      ? api(`/organizations/${organization.id}`, "PATCH", changedFields(initial, values))
      : api("/organizations", "POST", values),
  );
  return (
    <Modal title={organization ? "Edit organization" : "Add organization"} onClose={onClose}>
      <form
        className={ui.form}
        noValidate
        onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onClose }))}
      >
        <Field
          label="Name"
          error={formState.errors.name?.message ?? serverError(save.error, "name")}
        >
          <input {...register("name", { validate: (v) => !!v.trim() || "Enter a name." })} />
        </Field>
        <Field label="Website">
          <input {...register("website")} />
        </Field>
        <Field label="Industry">
          <input {...register("industry")} />
        </Field>
        <Field label="Notes">
          <textarea rows={3} {...register("notes")} />
        </Field>
        <FormFooter onClose={onClose} saving={save.isPending} error={save.error} />
      </form>
    </Modal>
  );
}
