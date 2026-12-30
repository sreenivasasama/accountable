import { useCallback, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { api, useApi, useSave } from "../api/client";
import type { Contact, Organization, OrganizationRow } from "../api/types";
import { label, STATUSES, type Status } from "../lib/stages";
import { changedFields, Field, FormFooter, serverError } from "./Form";
import { Modal } from "./Modal";
import ui from "./ui.module.css";

const initialValues = (contact?: Contact) => ({
  name: contact?.name ?? "",
  organization_id: String(contact?.organization_id ?? ""),
  status: (contact?.status ?? "lead") as Status,
  email: contact?.email ?? "",
  phone: contact?.phone ?? "",
  job_title: contact?.job_title ?? "",
});

/** A button that opens a box to add an organization without leaving the contact form. */
function NewOrganization({ onAdded }: { onAdded: (id: number) => void }) {
  const [name, setName] = useState<string | null>(null);
  const addOrganization = useSave((name: string) =>
    api<Organization>("/organizations", "POST", { name }),
  );
  // The box appears because the user asked for it, so the cursor goes there.
  const focus = useCallback((input: HTMLInputElement | null) => input?.focus(), []);
  const add = () => {
    if (!name?.trim()) return;
    addOrganization.mutate(name, {
      onSuccess: (created) => {
        onAdded(created.id);
        setName(null);
      },
    });
  };

  if (name === null)
    return (
      <div>
        <button type="button" className={ui.small} onClick={() => setName("")}>
          Add new organization
        </button>
      </div>
    );
  return (
    <div className={ui.inline}>
      <input
        ref={focus}
        className={ui.input}
        aria-label="New organization name"
        placeholder="New organization name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          add();
        }}
      />
      <button
        type="button"
        className={ui.button}
        onClick={add}
        disabled={addOrganization.isPending}
      >
        Add
      </button>
    </div>
  );
}

export function ContactForm({ contact, onClose }: { contact?: Contact; onClose: () => void }) {
  const initial = initialValues(contact);
  const { register, control, handleSubmit, setValue, formState } = useForm({
    defaultValues: initial,
  });
  const { errors } = formState;
  const organizations = useApi<OrganizationRow[]>("/organizations");
  const save = useSave((values: typeof initial) => {
    const body = contact ? changedFields(initial, values) : values;
    const sent =
      "organization_id" in body ? { ...body, organization_id: Number(body.organization_id) } : body;
    return contact ? api(`/contacts/${contact.id}`, "PATCH", sent) : api("/contacts", "POST", sent);
  });

  return (
    <Modal title={contact ? "Edit contact" : "Add contact"} onClose={onClose}>
      <form
        className={ui.form}
        noValidate
        onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onClose }))}
      >
        <Field label="Name" error={errors.name?.message ?? serverError(save.error, "name")}>
          <input {...register("name", { validate: (v) => !!v.trim() || "Enter a name." })} />
        </Field>
        <Field
          label="Organization"
          error={errors.organization_id?.message ?? serverError(save.error, "organization_id")}
        >
          <Controller
            name="organization_id"
            control={control}
            rules={{ required: "Choose an organization." }}
            render={({ field }) => (
              <select {...field}>
                <option value="">Choose an organization</option>
                {organizations.data?.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            )}
          />
        </Field>
        <NewOrganization
          onAdded={(id) => setValue("organization_id", String(id), { shouldValidate: true })}
        />
        <Field label="Status">
          <select {...register("status")}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Job title">
          <input {...register("job_title")} />
        </Field>
        <div className={ui.pair}>
          <Field label="Email">
            <input {...register("email")} />
          </Field>
          <Field label="Phone">
            <input {...register("phone")} />
          </Field>
        </div>
        <FormFooter onClose={onClose} saving={save.isPending} error={save.error} />
      </form>
    </Modal>
  );
}
